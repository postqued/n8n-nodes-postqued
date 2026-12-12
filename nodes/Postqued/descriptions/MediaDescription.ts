import type { INodeProperties } from 'n8n-workflow';
import { idLocator, returnAllAndLimit, simplifyField } from './common';

const show = (operation: string[]) => ({ resource: ['media'], operation });

export const mediaOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['media'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Remove a file from the media library',
				action: 'Delete a media file',
			},
			{
				name: 'Download',
				value: 'download',
				description: 'Download a file from the media library as binary data',
				action: 'Download a media file',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve a file’s details, including its URL',
				action: 'Get a media file',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of files in the media library',
				action: 'Get many media files',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Rename a file or change its alt text',
				action: 'Update a media file',
			},
			{
				name: 'Upload',
				value: 'upload',
				description: 'Add an image, video or PDF from binary data to the media library',
				action: 'Upload a media file',
			},
		],
		default: 'upload',
	},
];

export const mediaFields: INodeProperties[] = [
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		hint: 'The name of the input binary field containing the file to upload',
		displayOptions: { show: show(['upload']) },
	},
	{
		displayName: 'Options',
		name: 'uploadOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['upload']) },
		options: [
			{
				displayName: 'Duration (Ms)',
				name: 'durationMs',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0 },
				description: 'Length of a video in milliseconds',
			},
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: '',
				placeholder: 'e.g. launch-video.mp4',
				description: 'Name to save the file under. Defaults to the name of the binary file.',
			},
			{
				displayName: 'Height',
				name: 'height',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0 },
				description: 'Height of the image or video in pixels',
			},
			{
				displayName: 'Width',
				name: 'width',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0 },
				description: 'Width of the image or video in pixels',
			},
		],
	},
	idLocator({
		name: 'mediaId',
		displayName: 'Media File',
		description: 'The file in the media library',
		searchListMethod: 'searchMedia',
		show: show(['delete', 'download', 'get', 'update']),
	}),
	{
		displayName: 'Put Output File in Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		hint: 'The name of the output binary field to put the file in',
		displayOptions: { show: show(['download']) },
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: [
			{
				displayName: 'Alt Text',
				name: 'alt',
				type: 'string',
				default: '',
				description: 'A description of the image for people using screen readers',
			},
			{
				displayName: 'File Name',
				name: 'filename',
				type: 'string',
				default: '',
				placeholder: 'e.g. launch-video.mp4',
			},
		],
	},
	...returnAllAndLimit(show(['getAll'])),
	simplifyField(show(['get', 'getAll', 'upload'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Media Type',
				name: 'mediaType',
				type: 'options',
				default: 'all',
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Document', value: 'document' },
					{ name: 'Image', value: 'image' },
					{ name: 'Video', value: 'video' },
				],
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. launch',
				description: 'Only files whose name contains this text',
			},
		],
	},
];
