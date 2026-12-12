import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { getLocatorValue, postquedApiRequest } from '../GenericFunctions';

const actionPaths: Record<string, { path: string; body: IDataObject }> = {
	delete: { path: '/v2/engagement/comments/delete', body: {} },
	hide: { path: '/v2/engagement/comments/hide', body: { hidden: true } },
	unhide: { path: '/v2/engagement/comments/hide', body: { hidden: false } },
	like: { path: '/v2/engagement/comments/like', body: { liked: true } },
	unlike: { path: '/v2/engagement/comments/like', body: { liked: false } },
	reply: { path: '/v2/engagement/comments/reply', body: {} },
};

function flattenInbox(items: IDataObject[]): IDataObject[] {
	const comments: IDataObject[] = [];
	for (const item of items) {
		const account = (item.account as IDataObject | undefined) ?? {};
		const engagement = (item.engagement as IDataObject | undefined) ?? {};
		const post = {
			id: item.id,
			publishId: item.publishId,
			platform: item.platform,
			externalPostId: item.externalPostId,
			caption: item.caption,
			completedAt: item.completedAt,
		};
		for (const comment of (engagement.comments as IDataObject[] | undefined) ?? []) {
			comments.push({
				...comment,
				accountId: account.id,
				accountUsername: account.username,
				post,
			});
		}
	}
	return comments;
}

export async function executeComment(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'getAll') {
		const limit = this.getNodeParameter('postLimit', itemIndex) as number;
		const response = await postquedApiRequest.call(this, 'GET', '/v2/engagement', undefined, {
			workspaceId,
			limit: String(limit),
		});
		return flattenInbox((response.items as IDataObject[] | undefined) ?? []);
	}

	const accountId = getLocatorValue.call(this, 'accountId', itemIndex, 'Account');

	if (operation === 'create') {
		return await postquedApiRequest.call(this, 'POST', '/v2/engagement/posts/comment', {
			workspaceId,
			accountId,
			postId: (this.getNodeParameter('postId', itemIndex) as string).trim(),
			message: this.getNodeParameter('message', itemIndex) as string,
		});
	}

	const action = actionPaths[operation];
	if (action) {
		const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
		const body: IDataObject = {
			workspaceId,
			accountId,
			commentId: (this.getNodeParameter('commentId', itemIndex) as string).trim(),
			...action.body,
		};
		if (additional.postId) body.postId = String(additional.postId).trim();
		if (operation === 'reply') body.message = this.getNodeParameter('message', itemIndex) as string;
		const response = await postquedApiRequest.call(this, 'POST', action.path, body);
		return operation === 'delete' ? { deleted: true } : response;
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
