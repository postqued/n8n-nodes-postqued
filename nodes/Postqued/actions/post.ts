import { randomUUID } from 'crypto';
import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
	encodePath,
	getLocatorValue,
	parseIdList,
	parseJsonObject,
	postquedApiRequest,
	toIsoString,
} from '../GenericFunctions';
import { simplifyPlatformPost } from './simplify';
import {
	captionOverrides,
	getAccountPlatforms,
	optionsForPlatform,
	platformFor,
	platformOptions,
} from './targets';

function scheduledTime(this: IExecuteFunctions, itemIndex: number): string | null {
	const when = this.getNodeParameter('when', itemIndex) as string;
	if (when !== 'schedule') return null;
	return toIsoString.call(
		this,
		this.getNodeParameter('scheduledAt', itemIndex),
		'Scheduled Time',
		itemIndex,
	);
}

async function listPosts(
	this: IExecuteFunctions,
	workspaceId: string,
	itemIndex: number,
): Promise<IDataObject[]> {
	const returnAll = this.getNodeParameter('returnAll', itemIndex) as boolean;
	const limit = returnAll ? undefined : (this.getNodeParameter('limit', itemIndex) as number);
	const filters = this.getNodeParameter('filters', itemIndex, {}) as IDataObject;
	const hasStart = Boolean(filters.startDate);
	const hasEnd = Boolean(filters.endDate);
	if (hasStart !== hasEnd) {
		throw new NodeOperationError(this.getNode(), "Set both 'From' and 'To', or neither", {
			itemIndex,
		});
	}
	const qs: IDataObject = { workspaceId };
	if (hasStart) {
		qs.startDate = toIsoString.call(this, filters.startDate, 'From', itemIndex);
		qs.endDate = toIsoString.call(this, filters.endDate, 'To', itemIndex);
	}
	const statuses = parseIdList(filters.statuses);
	const platforms = parseIdList(filters.platforms);
	const accountIds = parseIdList(filters.accountIds);
	if (statuses.length) qs.status = statuses.join(',');
	if (platforms.length) qs.platform = platforms.join(',');
	if (accountIds.length) qs.accountId = accountIds.join(',');

	const posts: IDataObject[] = [];
	let cursor: string | undefined;
	do {
		const pageQs: IDataObject = { ...qs, cursor };
		if (limit !== undefined) pageQs.limit = String(Math.min(limit - posts.length, 100));
		const response = await postquedApiRequest.call(this, 'GET', '/v2/publish', undefined, pageQs);
		posts.push(...((response.posts as IDataObject[] | undefined) ?? []));
		cursor = typeof response.nextCursor === 'string' ? response.nextCursor : undefined;
	} while (cursor && (limit === undefined || posts.length < limit));
	return limit === undefined ? posts : posts.slice(0, limit);
}

export async function executePost(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
	platformCache: Map<string, Map<string, string>>,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'create') {
		const accounts = parseIdList(this.getNodeParameter('accounts', itemIndex));
		if (!accounts.length) {
			throw new NodeOperationError(this.getNode(), "Choose at least one account in 'Accounts'", {
				itemIndex,
			});
		}
		const caption = this.getNodeParameter('caption', itemIndex) as string;
		const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
		const dispatchAt = scheduledTime.call(this, itemIndex);
		const overrides = captionOverrides(additional.captionOverrides);
		const optionsByPlatform = platformOptions.call(this, additional.platformOptions, itemIndex);
		const platforms = await getAccountPlatforms.call(this, workspaceId, platformCache);
		const intent = additional.sendToDrafts === true ? 'draft' : 'publish';
		const targets = accounts.map((accountId) => {
			const platform = platformFor.call(this, platforms, accountId, itemIndex);
			const options = optionsForPlatform(optionsByPlatform, platform);
			return {
				platform,
				accountId,
				intent,
				caption: overrides.get(accountId) ?? caption,
				dispatchAt,
				...(options ? { options } : {}),
			};
		});
		const dryRun = additional.dryRun === true;
		const body: IDataObject = {
			workspaceId,
			contentIds: parseIdList(additional.mediaIds),
			targets,
			dryRun,
		};
		const headers: IDataObject = {};
		if (!dryRun) {
			headers['Idempotency-Key'] = randomUUID();
		}
		return await postquedApiRequest.call(this, 'POST', '/v2/publish', body, undefined, {
			headers,
		});
	}

	if (operation === 'getAll') {
		const posts = await listPosts.call(this, workspaceId, itemIndex);
		const simplify = this.getNodeParameter('simplify', itemIndex, true) as boolean;
		return simplify ? posts.map(simplifyPlatformPost) : posts;
	}

	if (['get', 'delete', 'cancel', 'getDuplicateTemplate'].includes(operation)) {
		const postId = encodePath(getLocatorValue.call(this, 'postId', itemIndex, 'Post'));
		const qs = { workspaceId };
		if (operation === 'get') {
			return await postquedApiRequest.call(this, 'GET', `/v2/publish/${postId}`, undefined, qs);
		}
		if (operation === 'getDuplicateTemplate') {
			return await postquedApiRequest.call(
				this,
				'GET',
				`/v2/publish/${postId}/duplicate`,
				undefined,
				qs,
			);
		}
		if (operation === 'cancel') {
			return await postquedApiRequest.call(
				this,
				'POST',
				`/v2/publish/${postId}/cancel`,
				undefined,
				qs,
			);
		}
		await postquedApiRequest.call(this, 'DELETE', `/v2/publish/${postId}`, undefined, qs);
		return { deleted: true };
	}

	const targetId = encodePath(
		getLocatorValue.call(this, 'platformPostId', itemIndex, 'Platform Post'),
	);
	const base = `/v2/publish/target/${targetId}`;

	if (operation === 'cancelPlatformPost') {
		return await postquedApiRequest.call(this, 'POST', `${base}/cancel`, undefined, {
			workspaceId,
		});
	}
	if (operation === 'getPlatformPostLink') {
		return await postquedApiRequest.call(this, 'GET', `${base}/external-url`, undefined, {
			workspaceId,
		});
	}
	if (operation === 'editPlatformPost') {
		const caption = this.getNodeParameter('caption', itemIndex) as string;
		const editFields = this.getNodeParameter('editFields', itemIndex, {}) as IDataObject;
		const options = parseJsonObject.call(this, editFields.options, 'Options (JSON)', itemIndex);
		const body: IDataObject = { caption };
		if (Object.keys(options).length) body.options = options;
		return await postquedApiRequest.call(this, 'POST', `${base}/edit`, body, { workspaceId });
	}
	if (operation === 'reschedulePlatformPost') {
		const dispatchAt = scheduledTime.call(this, itemIndex);
		return await postquedApiRequest.call(this, 'PATCH', base, { workspaceId, dispatchAt });
	}
	if (operation === 'retryPlatformPost') {
		const dispatchAt = scheduledTime.call(this, itemIndex);
		return await postquedApiRequest.call(this, 'POST', `${base}/retry`, undefined, {
			workspaceId,
			...(dispatchAt ? { dispatchAt } : {}),
		});
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
