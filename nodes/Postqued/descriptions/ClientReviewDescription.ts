import type { INodeProperties } from 'n8n-workflow';
import { idLocator, returnAllAndLimit, revisionPinOptions } from './common';

const show = (operation: string[]) => ({ resource: ['clientReview'], operation });

export const clientReviewOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['clientReview'] } },
		options: [
			{
				name: 'Add Comment',
				value: 'addComment',
				description: 'Comment on a post you were asked to review',
				action: 'Add a comment to a client review',
			},
			{
				name: 'Approve',
				value: 'approve',
				description: 'Approve a post you were asked to review',
				action: 'Approve a client review',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve a post you were asked to review',
				action: 'Get a client review',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of posts you were asked to review',
				action: 'Get many client reviews',
			},
			{
				name: 'Request Changes',
				value: 'requestChanges',
				description: 'Ask for changes to a post you were asked to review',
				action: 'Request changes on a client review',
			},
			{
				name: 'Suggest Change',
				value: 'suggestChange',
				description: 'Suggest replacing part of a caption in a post you were asked to review',
				action: 'Suggest a change on a client review',
			},
		],
		default: 'getAll',
	},
];

export const clientReviewFields: INodeProperties[] = [
	idLocator({
		name: 'clientReviewId',
		displayName: 'Post',
		description: 'The post you were asked to review',
		searchListMethod: 'searchClientReviews',
		show: show(['addComment', 'approve', 'get', 'requestChanges', 'suggestChange']),
	}),
	{
		displayName: 'Comment',
		name: 'comment',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		description: 'The text of the comment',
		displayOptions: { show: show(['addComment', 'requestChanges']) },
	},
	{
		displayName: 'Account Position',
		name: 'targetIndex',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { minValue: 0 },
		description:
			"Which account’s caption to change, counting from 0 in the order of the post's accounts",
		displayOptions: { show: show(['suggestChange']) },
	},
	{
		displayName: 'Text to Replace',
		name: 'originalText',
		type: 'string',
		required: true,
		default: '',
		description: 'The part of the caption to replace. The first match in the caption is used.',
		displayOptions: { show: show(['suggestChange']) },
	},
	{
		displayName: 'Replacement Text',
		name: 'replacementText',
		type: 'string',
		required: true,
		default: '',
		description: 'The text to put in its place',
		displayOptions: { show: show(['suggestChange']) },
	},
	...returnAllAndLimit(show(['getAll'])),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['addComment', 'approve', 'requestChanges', 'suggestChange']) },
		options: [
			{
				displayName: 'Comment',
				name: 'comment',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'A comment to add along with the approval',
				displayOptions: { show: { '/operation': ['approve'] } },
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				description: 'Why you suggest this change',
				displayOptions: { show: { '/operation': ['suggestChange'] } },
			},
			...revisionPinOptions,
		],
	},
];
