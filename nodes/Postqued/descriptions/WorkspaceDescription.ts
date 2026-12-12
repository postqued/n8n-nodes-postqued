import type { INodeProperties } from 'n8n-workflow';
import { returnAllAndLimit } from './common';

const show = (operation: string[]) => ({ resource: ['workspace'], operation });

export const workspaceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['workspace'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new workspace in the organization of the API key',
				action: 'Create a workspace',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of the workspaces the API key can use',
				action: 'Get many workspaces',
			},
		],
		default: 'getAll',
	},
];

export const workspaceFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Acme Corp',
		description: 'The name of the new workspace',
		displayOptions: { show: show(['create']) },
	},
	...returnAllAndLimit(show(['getAll'])),
];
