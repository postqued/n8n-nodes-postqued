import type { IDataObject } from 'n8n-workflow';

function pick(source: IDataObject, keys: string[]): IDataObject {
	const result: IDataObject = {};
	for (const key of keys) {
		if (key in source) result[key] = source[key];
	}
	return result;
}

export function simplifyPlatformPost(post: IDataObject): IDataObject {
	return pick(post, [
		'targetId',
		'publishId',
		'platform',
		'accountId',
		'status',
		'caption',
		'dispatchAt',
		'externalUrl',
		'errorMessage',
		'createdAt',
	]);
}

export function simplifyAccount(account: IDataObject): IDataObject {
	return pick(account, [
		'id',
		'platform',
		'username',
		'displayName',
		'status',
		'kind',
		'followerCount',
		'avatarUrl',
		'capabilities',
		'createdAt',
	]);
}

export function simplifyMedia(asset: IDataObject): IDataObject {
	return pick(asset, [
		'id',
		'filename',
		'mediaType',
		'mimeType',
		'url',
		'size',
		'width',
		'height',
		'durationMs',
		'createdAt',
	]);
}

export function simplifyApproval(post: IDataObject): IDataObject {
	const owner = post.owner as IDataObject | undefined;
	return {
		...pick(post, [
			'id',
			'title',
			'status',
			'version',
			'currentRevisionId',
			'approvedRevisionId',
			'changedAfterApproval',
		]),
		ownerName: owner?.name ?? null,
		...pick(post, ['createdAt', 'updatedAt']),
	};
}
