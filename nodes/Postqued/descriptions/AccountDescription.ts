import type { INodeProperties } from 'n8n-workflow';
import { accountLocator, returnAllAndLimit, simplifyField } from './common';

const show = (operation: string[]) => ({ resource: ['account'], operation });

const accountOperationsWithLocator = [
	'disconnect',
	'getPinterestBoards',
	'getTikTokCreatorInfo',
	'lookUpInstagramAccount',
	'searchInstagramAudio',
	'searchLinkedInCompanies',
	'searchMastodonAccounts',
];

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Connect Bluesky',
				value: 'connectBluesky',
				description: 'Connect a Bluesky account with an app password',
				action: 'Connect an account with an app password',
			},
			{
				name: 'Disconnect',
				value: 'disconnect',
				description: 'Disconnect an account and remove its stored access from Postqued',
				action: 'Disconnect an account',
			},
			{
				name: 'Get Connect Link',
				value: 'getConnectLink',
				description:
					'Create a sign-in link that connects a social account to the workspace when someone opens it',
				action: 'Get a connect link for an account',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of the accounts connected to the workspace',
				action: 'Get many accounts',
			},
			{
				name: 'Get Pinterest Boards',
				value: 'getPinterestBoards',
				description: 'List the boards a connected Pinterest account can pin to',
				action: 'Get boards of an account',
			},
			{
				name: 'Get TikTok Creator Info',
				value: 'getTikTokCreatorInfo',
				description: 'Retrieve the current TikTok posting permissions, privacy choices and video length limit',
				action: 'Get creator info for an account',
			},
			{
				name: 'Look Up Instagram Account',
				value: 'lookUpInstagramAccount',
				description: 'Find an Instagram professional account by username, for example to add a collaborator',
				action: 'Look up a professional account by username',
			},
			{
				name: 'Search Instagram Audio',
				value: 'searchInstagramAudio',
				description: 'List music or original sound that a connected Instagram account can add to a reel',
				action: 'Search audio for an account',
			},
			{
				name: 'Search LinkedIn Companies',
				value: 'searchLinkedInCompanies',
				description: 'Search organizations that a connected LinkedIn account can mention',
				action: 'Search companies for an account',
			},
			{
				name: 'Search Mastodon Accounts',
				value: 'searchMastodonAccounts',
				description: 'Search Mastodon accounts from a connected Mastodon account',
				action: 'Search people to mention from an account',
			},
		],
		default: 'getAll',
	},
];

export const accountFields: INodeProperties[] = [
	accountLocator(show(accountOperationsWithLocator)),
	...returnAllAndLimit(show(['getAll'])),
	simplifyField(show(['getAll'])),
	{
		displayName: 'Platform Name or ID',
		name: 'platform',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getConnectPlatforms' },
		required: true,
		default: '',
		description:
			'The network to connect. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: show(['getConnectLink']) },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['getConnectLink']) },
		options: [
			{
				displayName: 'Connection Type',
				name: 'connectionMode',
				type: 'options',
				default: 'instagram',
				description:
					'For Instagram, whether to sign in with Instagram or through a Facebook Page. For LinkedIn, choose Company Page to connect a page instead of a personal profile.',
				options: [
					{ name: 'Company Page (LinkedIn)', value: 'organization' },
					{ name: 'Instagram Login', value: 'instagram' },
					{ name: 'Through Facebook (Instagram)', value: 'facebook' },
				],
			},
			{
				displayName: 'Mastodon Server',
				name: 'instance',
				type: 'string',
				default: '',
				placeholder: 'e.g. mastodon.social',
				description: 'The Mastodon server the account is on',
			},
			{
				displayName: 'Redirect Path',
				name: 'redirectAfter',
				type: 'string',
				default: '',
				placeholder: 'e.g. /accounts',
				description: 'The page in the Postqued app to open after the account is connected',
			},
		],
	},
	{
		displayName: 'Handle or Email',
		name: 'identifier',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. nathan.bsky.social',
		description: 'The Bluesky handle or email address of the account',
		displayOptions: { show: show(['connectBluesky']) },
	},
	{
		displayName: 'App Password',
		name: 'appPassword',
		type: 'string',
		typeOptions: { password: true },
		required: true,
		default: '',
		description: 'An app password created in Bluesky under Settings > Privacy and security > App passwords',
		displayOptions: { show: show(['connectBluesky']) },
	},
	{
		displayName: 'Audio Type',
		name: 'audioType',
		type: 'options',
		default: 'music',
		options: [
			{ name: 'Music', value: 'music' },
			{ name: 'Original Sound', value: 'original_sound' },
		],
		displayOptions: { show: show(['searchInstagramAudio']) },
	},
	{
		displayName: 'Username',
		name: 'username',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. n8n.io',
		description: 'The Instagram username to look up, without the @',
		displayOptions: { show: show(['lookUpInstagramAccount']) },
	},
	{
		displayName: 'Search Term',
		name: 'query',
		type: 'string',
		default: '',
		placeholder: 'e.g. automation',
		description: 'Text to search for',
		displayOptions: {
			show: show(['searchLinkedInCompanies', 'searchMastodonAccounts']),
		},
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: show([
				'getPinterestBoards',
				'searchLinkedInCompanies',
				'searchMastodonAccounts',
			]),
		},
		options: [
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 50,
				typeOptions: { minValue: 1 },
				description: 'Max number of results to return',
			},
		],
	},
];
