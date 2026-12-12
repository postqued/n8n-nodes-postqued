import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { encodePath, getLocatorValue, postquedApiRequest, sliceToLimit } from '../GenericFunctions';
import { findSelection, readPin } from './approval';

export async function executeClientReview(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'getAll') {
		const response = (await postquedApiRequest.call(this, 'GET', '/v2/client-reviews', undefined, {
			workspaceId,
		})) as unknown as IDataObject[];
		return sliceToLimit.call(this, Array.isArray(response) ? response : [], itemIndex);
	}

	const postId = encodePath(getLocatorValue.call(this, 'clientReviewId', itemIndex, 'Post'));
	const base = `/v2/client-reviews/${postId}`;
	const detail = await postquedApiRequest.call(this, 'GET', base, undefined, { workspaceId });
	if (operation === 'get') return detail;

	const options = this.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const pin = readPin(options, { revisionId: detail.currentRevisionId, version: detail.version });

	if (operation === 'suggestChange') {
		const revision = (detail.currentRevision as IDataObject | undefined) ?? {};
		const targetIndex = this.getNodeParameter('targetIndex', itemIndex) as number;
		const originalText = this.getNodeParameter('originalText', itemIndex) as string;
		const selection = findSelection.call(
			this,
			(revision.targets as IDataObject[] | undefined) ?? [],
			targetIndex,
			originalText,
			itemIndex,
		);
		const body: IDataObject = {
			workspaceId,
			...pin,
			targetIndex,
			field: 'caption',
			...selection,
			originalText,
			replacementText: this.getNodeParameter('replacementText', itemIndex) as string,
		};
		if (options.note) body.note = options.note;
		return await postquedApiRequest.call(this, 'POST', `${base}/suggestions`, body);
	}

	const paths: Record<string, string> = {
		addComment: 'comments',
		approve: 'approve',
		requestChanges: 'request-changes',
	};
	const path = paths[operation];
	if (path) {
		const comment =
			operation === 'approve'
				? (options.comment as string | undefined)
				: (this.getNodeParameter('comment', itemIndex) as string);
		return await postquedApiRequest.call(this, 'POST', `${base}/${path}`, {
			workspaceId,
			...pin,
			...(comment ? { comment } : {}),
		});
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
