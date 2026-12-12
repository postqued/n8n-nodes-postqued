import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { getLocatorValue, postquedApiRequest } from '../GenericFunctions';

export async function executeAnalytics(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[]> {
	const accountId = getLocatorValue.call(this, 'accountId', itemIndex, 'Account');
	const range = this.getNodeParameter('range', itemIndex) as string;

	if (operation === 'getPostMetrics') {
		const limit = this.getNodeParameter('limit', itemIndex) as number;
		const response = await postquedApiRequest.call(this, 'GET', '/v2/analytics/posts', undefined, {
			workspaceId,
			accountId,
			range,
			limit: String(limit),
		});
		return (response.posts as IDataObject[] | undefined) ?? [];
	}

	if (operation === 'getTikTokVideos') {
		const returnAll = this.getNodeParameter('returnAll', itemIndex) as boolean;
		const limit = returnAll ? undefined : (this.getNodeParameter('limit', itemIndex) as number);
		const videos: IDataObject[] = [];
		let cursor: number | undefined;
		let hasMore = true;
		while (hasMore && (limit === undefined || videos.length < limit)) {
			const response = await postquedApiRequest.call(
				this,
				'GET',
				'/v2/analytics/videos',
				undefined,
				{
					workspaceId,
					accountId,
					range,
					...(cursor !== undefined ? { cursor: String(cursor) } : {}),
				},
			);
			const page = (response.videos as IDataObject[] | undefined) ?? [];
			videos.push(...page);
			const nextCursor = typeof response.cursor === 'number' ? response.cursor : undefined;
			hasMore =
				response.hasMore === true && page.length > 0 && nextCursor !== undefined && nextCursor !== cursor;
			cursor = nextCursor;
		}
		return limit === undefined ? videos : videos.slice(0, limit);
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
