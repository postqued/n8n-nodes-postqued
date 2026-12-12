import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { executeAccount } from './actions/account';
import { executeAnalytics } from './actions/analytics';
import { executeApproval } from './actions/approval';
import { executeClientReview } from './actions/clientReview';
import { executeComment } from './actions/comment';
import { executeMedia } from './actions/media';
import { executePost } from './actions/post';
import { executeCollaborator, executeWorkspace } from './actions/workspace';
import { accountFields, accountOperations } from './descriptions/AccountDescription';
import { analyticsFields, analyticsOperations } from './descriptions/AnalyticsDescription';
import { approvalFields, approvalOperations } from './descriptions/ApprovalDescription';
import { clientReviewFields, clientReviewOperations } from './descriptions/ClientReviewDescription';
import { collaboratorFields, collaboratorOperations } from './descriptions/CollaboratorDescription';
import { commentFields, commentOperations } from './descriptions/CommentDescription';
import { idLocator } from './descriptions/common';
import { mediaFields, mediaOperations } from './descriptions/MediaDescription';
import { postFields, postOperations } from './descriptions/PostDescription';
import { workspaceFields, workspaceOperations } from './descriptions/WorkspaceDescription';
import { getWorkspaceId, toPostquedError } from './GenericFunctions';
import * as listSearch from './methods/listSearch';
import * as loadOptions from './methods/loadOptions';

const workspaceLocator = idLocator({
	name: 'workspace',
	displayName: 'Workspace',
	description: 'The Postqued workspace to work in',
	searchListMethod: 'searchWorkspaces',
	show: {
		resource: ['account', 'analytics', 'approval', 'clientReview', 'collaborator', 'comment', 'media', 'post'],
	},
});

export class Postqued implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Postqued',
		name: 'postqued',
		icon: { light: 'file:../../icons/postqued.svg', dark: 'file:../../icons/postqued.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Schedule and publish social media posts, run approvals and manage comments with Postqued',
		defaults: { name: 'Postqued' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'postquedApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Analytics', value: 'analytics' },
					{ name: 'Approval', value: 'approval' },
					{ name: 'Client Review', value: 'clientReview' },
					{ name: 'Collaborator', value: 'collaborator' },
					{ name: 'Comment', value: 'comment' },
					{ name: 'Media', value: 'media' },
					{ name: 'Post', value: 'post' },
					{ name: 'Workspace', value: 'workspace' },
				],
				default: 'post',
			},
			...accountOperations,
			...analyticsOperations,
			...approvalOperations,
			...clientReviewOperations,
			...collaboratorOperations,
			...commentOperations,
			...mediaOperations,
			...postOperations,
			...workspaceOperations,
			workspaceLocator,
			...accountFields,
			...analyticsFields,
			...approvalFields,
			...clientReviewFields,
			...collaboratorFields,
			...commentFields,
			...mediaFields,
			...postFields,
			...workspaceFields,
		],
	};

	methods = { listSearch, loadOptions };

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const platformCache = new Map<string, Map<string, string>>();

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const resource = this.getNodeParameter('resource', itemIndex) as string;
				const operation = this.getNodeParameter('operation', itemIndex) as string;
				let result: IDataObject | IDataObject[] | INodeExecutionData;

				if (resource === 'workspace') {
					result = await executeWorkspace.call(this, operation, itemIndex);
				} else {
					const workspaceId = getWorkspaceId.call(this, itemIndex);
					if (resource === 'post') {
						result = await executePost.call(this, operation, itemIndex, workspaceId, platformCache);
					} else if (resource === 'approval') {
						result = await executeApproval.call(
							this,
							operation,
							itemIndex,
							workspaceId,
							platformCache,
						);
					} else if (resource === 'clientReview') {
						result = await executeClientReview.call(this, operation, itemIndex, workspaceId);
					} else if (resource === 'media') {
						result = await executeMedia.call(this, operation, itemIndex, workspaceId);
					} else if (resource === 'account') {
						result = await executeAccount.call(this, operation, itemIndex, workspaceId);
					} else if (resource === 'analytics') {
						result = await executeAnalytics.call(this, operation, itemIndex, workspaceId);
					} else if (resource === 'comment') {
						result = await executeComment.call(this, operation, itemIndex, workspaceId);
					} else if (resource === 'collaborator') {
						result = await executeCollaborator.call(this, operation, itemIndex, workspaceId);
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`The resource '${resource}' is not supported`,
							{ itemIndex },
						);
					}
				}

				if (!Array.isArray(result) && 'binary' in result && 'json' in result) {
					const entry = result as INodeExecutionData;
					returnData.push({ json: entry.json, binary: entry.binary, pairedItem: { item: itemIndex } });
					continue;
				}
				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(result as IDataObject | IDataObject[]),
					{ itemData: { item: itemIndex } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: itemIndex },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					if (error.context.itemIndex === undefined) error.context.itemIndex = itemIndex;
					throw new NodeOperationError(this.getNode(), error, { itemIndex });
				}
				throw toPostquedError(this.getNode(), error, itemIndex);
			}
		}

		return [returnData];
	}
}
