import type { INodeProperties } from 'n8n-workflow';
import { accountLocator, limitOnly, returnAllAndLimit } from './common';

const show = (operation: string[]) => ({ resource: ['analytics'], operation });

export const analyticsOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['analytics'] } },
		options: [
			{
				name: 'Get Post Metrics',
				value: 'getPostMetrics',
				description:
					'Retrieve recent posts of a TikTok, Facebook, Instagram, Threads, YouTube or LinkedIn account with their metrics and totals',
				action: 'Get post metrics for an account',
			},
			{
				name: 'Get TikTok Videos',
				value: 'getTikTokVideos',
				description: 'Retrieve the videos of a TikTok account with their views, likes, comments and shares',
				action: 'Get video analytics for an account',
			},
		],
		default: 'getPostMetrics',
	},
];

export const analyticsFields: INodeProperties[] = [
	accountLocator(show(['getPostMetrics', 'getTikTokVideos'])),
	{
		displayName: 'Period',
		name: 'range',
		type: 'options',
		default: '30',
		options: [
			{ name: 'Last 7 Days', value: '7' },
			{ name: 'Last 30 Days', value: '30' },
			{ name: 'Last 90 Days', value: '90' },
		],
		displayOptions: { show: show(['getPostMetrics']) },
	},
	limitOnly(show(['getPostMetrics']), 100),
	{
		displayName: 'Period',
		name: 'range',
		type: 'options',
		default: 'week',
		options: [
			{ name: 'All Time', value: 'all' },
			{ name: 'Last Month', value: 'month' },
			{ name: 'Last Week', value: 'week' },
		],
		displayOptions: { show: show(['getTikTokVideos']) },
	},
	...returnAllAndLimit(show(['getTikTokVideos'])),
];
