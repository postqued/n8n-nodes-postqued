import type { INodeProperties } from 'n8n-workflow';

const uuidRegex = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

type Show = NonNullable<NonNullable<INodeProperties['displayOptions']>['show']>;

export function idLocator(options: {
	name: string;
	displayName: string;
	description: string;
	searchListMethod: string;
	show: Show;
	searchable?: boolean;
	uuid?: boolean;
	placeholder?: string;
}): INodeProperties {
	return {
		displayName: options.displayName,
		name: options.name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		description: options.description,
		displayOptions: { show: options.show },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: options.searchListMethod,
					searchable: options.searchable ?? true,
				},
			},
			{
				displayName: 'ID',
				name: 'id',
				type: 'string',
				placeholder: options.placeholder ?? 'e.g. 3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b',
				validation:
					options.uuid === false
						? []
						: [
								{
									type: 'regex',
									properties: { regex: uuidRegex, errorMessage: 'Not a valid ID' },
								},
							],
			},
		],
	};
}

export function accountLocator(show: Show, description = 'The connected account to use'): INodeProperties {
	return idLocator({
		name: 'accountId',
		displayName: 'Account',
		description,
		searchListMethod: 'searchAccounts',
		show,
	});
}

export function returnAllAndLimit(show: Show, maxValue?: number): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			displayOptions: { show },
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			default: 50,
			typeOptions: { minValue: 1, ...(maxValue ? { maxValue } : {}) },
			description: 'Max number of results to return',
			displayOptions: { show: { ...show, returnAll: [false] } },
		},
	];
}

export function limitOnly(show: Show, maxValue?: number): INodeProperties {
	return {
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 1, ...(maxValue ? { maxValue } : {}) },
		description: 'Max number of results to return',
		displayOptions: { show },
	};
}

export const platformOptionsField: INodeProperties = {
	displayName: 'Platform Options (JSON)',
	name: 'platformOptions',
	type: 'json',
	default: '{}',
	description:
		'Settings per network, keyed by platform. For example {"tiktok": {"privacyLevel": "PUBLIC_TO_EVERYONE"}, "youtube": {"title": "My video"}}. See the README for the fields each network accepts.',
};

export const captionOverridesField: INodeProperties = {
	displayName: 'Caption per Account',
	name: 'captionOverrides',
	type: 'fixedCollection',
	placeholder: 'Add Caption',
	default: {},
	typeOptions: { multipleValues: true },
	description: "Use a different caption for some accounts instead of 'Caption'",
	options: [
		{
			displayName: 'Caption',
			name: 'values',
			values: [
				{
					displayName: 'Account Name or ID',
					name: 'accountId',
					type: 'options',
					typeOptions: { loadOptionsMethod: 'getPublishingAccounts' },
					default: '',
					description:
						'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				},
				{
					displayName: 'Caption',
					name: 'caption',
					type: 'string',
					typeOptions: { rows: 4 },
					default: '',
				},
			],
		},
	],
};

export const mediaIdsField: INodeProperties = {
	displayName: 'Media IDs',
	name: 'mediaIds',
	type: 'string',
	default: '',
	placeholder: 'e.g. 3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b',
	description:
		"Comma-separated IDs of files in the media library, in the order they should appear. Use the 'Media: Upload' operation to add files.",
};

export const accountsField = (show: Show, required: boolean): INodeProperties => ({
	displayName: 'Account Names or IDs',
	name: 'accounts',
	type: 'multiOptions',
	typeOptions: { loadOptionsMethod: 'getPublishingAccounts', loadOptionsDependsOn: ['workspace.value'] },
	required,
	default: [],
	description:
		'The connected accounts to post to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	displayOptions: { show },
});

export const revisionPinOptions: INodeProperties[] = [
	{
		displayName: 'Revision ID',
		name: 'revisionId',
		type: 'string',
		default: '',
		description:
			'Act only if this is still the current revision. Leave empty to use whatever revision is current.',
	},
	{
		displayName: 'Version',
		name: 'version',
		type: 'number',
		default: 0,
		typeOptions: { minValue: 0 },
		description:
			'Act only if the post is still at this version. Leave at 0 to use the current version.',
	},
];

export function simplifyField(show: Show): INodeProperties {
	return {
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show },
	};
}
