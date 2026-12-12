import type { INodeProperties } from 'n8n-workflow';
import { accountLocator } from './common';

const show = (operation: string[]) => ({ resource: ['comment'], operation });

const commentActions = ['delete', 'hide', 'like', 'reply', 'unhide', 'unlike'];

export const commentOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['comment'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Post a new comment on a social post through a connected account',
				action: 'Create a comment',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a comment, where the network allows it',
				action: 'Delete a comment',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description:
					'Retrieve recent published posts from the inbox, each with its latest comments',
				action: 'Get many comments',
			},
			{
				name: 'Hide',
				value: 'hide',
				description: 'Hide a comment from the public',
				action: 'Hide a comment',
			},
			{
				name: 'Like',
				value: 'like',
				description: 'Like a comment',
				action: 'Like a comment',
			},
			{
				name: 'Reply',
				value: 'reply',
				description: 'Reply to a comment through the connected account',
				action: 'Reply to a comment',
			},
			{
				name: 'Unhide',
				value: 'unhide',
				description: 'Show a hidden comment again',
				action: 'Unhide a comment',
			},
			{
				name: 'Unlike',
				value: 'unlike',
				description: 'Remove your like from a comment',
				action: 'Unlike a comment',
			},
		],
		default: 'getAll',
	},
];

export const commentFields: INodeProperties[] = [
	{
		displayName: 'Max Posts',
		name: 'postLimit',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 1, maxValue: 100 },
		description: 'Max number of recent published posts to read comments from',
		displayOptions: { show: show(['getAll']) },
	},
	accountLocator(
		show(['create', ...commentActions]),
		'The connected account that owns the post',
	),
	{
		displayName: 'Comment ID',
		name: 'commentId',
		type: 'string',
		required: true,
		default: '',
		description: "The comment's ID from 'Get Many'",
		displayOptions: { show: show(commentActions) },
	},
	{
		displayName: 'Post ID',
		name: 'postId',
		type: 'string',
		required: true,
		default: '',
		description: "The network's ID of the post, the 'externalPostId' from 'Get Many'",
		displayOptions: { show: show(['create']) },
	},
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		description: 'The text to post',
		displayOptions: { show: show(['create', 'reply']) },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(commentActions) },
		options: [
			{
				displayName: 'Post ID',
				name: 'postId',
				type: 'string',
				default: '',
				description:
					"The network's ID of the post the comment is on, the 'externalPostId' from 'Get Many'. TikTok needs it to reply to or hide a comment.",
			},
		],
	},
];
