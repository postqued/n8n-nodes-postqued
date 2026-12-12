import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
	encodePath,
	getLocatorValue,
	parseIdList,
	postquedApiRequest,
	sliceToLimit,
	toIsoString,
} from '../GenericFunctions';
import { simplifyApproval } from './simplify';
import {
	captionOverrides,
	getAccountPlatforms,
	optionsForPlatform,
	platformFor,
	platformOptions,
} from './targets';

type Pin = { expectedRevisionId: string; expectedVersion: number };

export function readPin(
	options: IDataObject,
	current: { revisionId: unknown; version: unknown },
): Pin {
	const revisionId = String(options.revisionId ?? '').trim();
	const version = Number(options.version ?? 0);
	return {
		expectedRevisionId: revisionId || String(current.revisionId),
		expectedVersion: version > 0 ? version : Number(current.version),
	};
}

export function findSelection(
	this: IExecuteFunctions,
	targets: IDataObject[],
	targetIndex: number,
	originalText: string,
	itemIndex: number,
): { platform: string; selectionStart: number; selectionEnd: number } {
	const target = targets[targetIndex];
	if (!target) {
		throw new NodeOperationError(
			this.getNode(),
			`The post has no account at position ${targetIndex} in 'Account Position'`,
			{ itemIndex, description: `The post has ${targets.length} accounts, counted from 0` },
		);
	}
	const caption = String(target.caption ?? '');
	const selectionStart = caption.indexOf(originalText);
	if (!originalText || selectionStart < 0) {
		throw new NodeOperationError(
			this.getNode(),
			"The caption does not contain the text in 'Text to Replace'",
			{ itemIndex, description: 'Copy the exact text from the current caption, including spaces' },
		);
	}
	return {
		platform: String(target.platform),
		selectionStart,
		selectionEnd: selectionStart + originalText.length,
	};
}

async function getDetail(
	this: IExecuteFunctions,
	postId: string,
	workspaceId: string,
): Promise<IDataObject> {
	return await postquedApiRequest.call(this, 'GET', `/v2/posts/${postId}`, undefined, {
		workspaceId,
	});
}

function currentRevision(detail: IDataObject): IDataObject {
	return (detail.currentRevision as IDataObject | undefined) ?? {};
}

async function buildTargets(
	this: IExecuteFunctions,
	itemIndex: number,
	workspaceId: string,
	platformCache: Map<string, Map<string, string>>,
	input: {
		accounts: string[];
		existing: IDataObject[];
		caption?: string;
		linkUrl?: string;
		overrides: Map<string, string>;
		options: IDataObject;
	},
): Promise<IDataObject[]> {
	const existingByAccount = new Map(input.existing.map((target) => [String(target.accountId), target]));
	const fallbackCaption = input.caption ?? String(input.existing[0]?.caption ?? '');
	const platforms = input.accounts.some((accountId) => !existingByAccount.has(accountId))
		? await getAccountPlatforms.call(this, workspaceId, platformCache)
		: new Map<string, string>();
	return input.accounts.map((accountId) => {
		const previous = existingByAccount.get(accountId);
		const platform = previous
			? String(previous.platform)
			: platformFor.call(this, platforms, accountId, itemIndex);
		const previousOptions = (previous?.options as IDataObject | undefined) ?? {};
		const newOptions = optionsForPlatform(input.options, platform);
		const options = newOptions ? { ...previousOptions, ...newOptions } : previousOptions;
		const linkUrl = input.linkUrl !== undefined ? input.linkUrl : previous?.linkUrl;
		return {
			platform,
			accountId,
			caption:
				input.overrides.get(accountId) ??
				input.caption ??
				(previous ? String(previous.caption ?? '') : fallbackCaption),
			...(linkUrl ? { linkUrl } : {}),
			...(Object.keys(options).length ? { options } : {}),
		};
	});
}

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

export async function executeApproval(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
	platformCache: Map<string, Map<string, string>>,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'getAll') {
		const response = (await postquedApiRequest.call(this, 'GET', '/v2/posts', undefined, {
			workspaceId,
		})) as unknown as IDataObject[];
		const posts = sliceToLimit.call(this, Array.isArray(response) ? response : [], itemIndex);
		const simplify = this.getNodeParameter('simplify', itemIndex, true) as boolean;
		return simplify ? posts.map(simplifyApproval) : posts;
	}

	if (operation === 'create') {
		const accounts = parseIdList(this.getNodeParameter('accounts', itemIndex));
		const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
		const targets = await buildTargets.call(this, itemIndex, workspaceId, platformCache, {
			accounts,
			existing: [],
			caption: this.getNodeParameter('caption', itemIndex, '') as string,
			linkUrl: additional.linkUrl ? String(additional.linkUrl) : undefined,
			overrides: captionOverrides(additional.captionOverrides),
			options: platformOptions.call(this, additional.platformOptions, itemIndex),
		});
		const body: IDataObject = {
			workspaceId,
			title: this.getNodeParameter('title', itemIndex) as string,
			assetIds: parseIdList(additional.mediaIds),
			targets,
		};
		if (additional.brief) body.brief = additional.brief;
		return await postquedApiRequest.call(this, 'POST', '/v2/posts', body);
	}

	const postId = encodePath(getLocatorValue.call(this, 'approvalId', itemIndex, 'Post'));
	const base = `/v2/posts/${postId}`;

	if (operation === 'get') return await getDetail.call(this, postId, workspaceId);

	if (operation === 'delete') {
		await postquedApiRequest.call(this, 'DELETE', base, undefined, { workspaceId });
		return { deleted: true };
	}

	if (operation === 'getReviewers') {
		return await postquedApiRequest.call(this, 'GET', `${base}/reviewers`, undefined, {
			workspaceId,
		});
	}
	if (operation === 'inviteReviewer') {
		return await postquedApiRequest.call(this, 'POST', `${base}/reviewer-invitations`, {
			workspaceId,
			email: this.getNodeParameter('email', itemIndex) as string,
		});
	}
	if (operation === 'revokeReviewerInvitation') {
		const invitationId = encodePath(
			(this.getNodeParameter('invitationId', itemIndex) as string).trim(),
		);
		return await postquedApiRequest.call(
			this,
			'POST',
			`${base}/reviewer-invitations/${invitationId}/revoke`,
			{ workspaceId },
		);
	}
	if (operation === 'removeReviewer') {
		const userId = encodePath(getLocatorValue.call(this, 'reviewerId', itemIndex, 'Reviewer'));
		return await postquedApiRequest.call(
			this,
			'DELETE',
			`${base}/reviewers/${userId}`,
			undefined,
			{ workspaceId },
		);
	}

	const options = this.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const detail = await getDetail.call(this, postId, workspaceId);
	const revision = currentRevision(detail);
	const pin = readPin(options, { revisionId: detail.currentRevisionId, version: detail.version });

	if (operation === 'update') {
		const updates = this.getNodeParameter('updateFields', itemIndex, {}) as IDataObject;
		const existing = (revision.targets as IDataObject[] | undefined) ?? [];
		const accounts =
			updates.accounts !== undefined
				? parseIdList(updates.accounts)
				: existing.map((target) => String(target.accountId));
		const targets = await buildTargets.call(this, itemIndex, workspaceId, platformCache, {
			accounts,
			existing,
			caption: updates.caption !== undefined ? String(updates.caption) : undefined,
			linkUrl: updates.linkUrl !== undefined ? String(updates.linkUrl) : undefined,
			overrides: captionOverrides(updates.captionOverrides),
			options: platformOptions.call(this, updates.platformOptions, itemIndex),
		});
		const brief = updates.brief !== undefined ? updates.brief : revision.brief;
		const body: IDataObject = {
			workspaceId,
			baseRevisionId: pin.expectedRevisionId,
			expectedVersion: pin.expectedVersion,
			title: updates.title !== undefined ? updates.title : revision.title,
			assetIds:
				updates.mediaIds !== undefined
					? parseIdList(updates.mediaIds)
					: ((revision.assetIds as string[] | undefined) ?? []),
			targets,
			...(brief ? { brief } : {}),
		};
		return await postquedApiRequest.call(this, 'POST', `${base}/revisions`, body);
	}

	if (operation === 'suggestChange') {
		const targetIndex = this.getNodeParameter('targetIndex', itemIndex) as number;
		const originalText = this.getNodeParameter('originalText', itemIndex) as string;
		const selection = findSelection.call(
			this,
			(revision.targets as IDataObject[] | undefined) ?? [],
			targetIndex,
			originalText,
			itemIndex,
		);
		const body: IDataObject = {
			workspaceId,
			...pin,
			targetIndex,
			field: 'caption',
			...selection,
			originalText,
			replacementText: this.getNodeParameter('replacementText', itemIndex) as string,
		};
		if (options.note) body.note = options.note;
		return await postquedApiRequest.call(this, 'POST', `${base}/suggestions`, body);
	}

	if (operation === 'acceptSuggestion' || operation === 'declineSuggestion') {
		const suggestionId = encodePath(
			(this.getNodeParameter('suggestionId', itemIndex) as string).trim(),
		);
		const action = operation === 'acceptSuggestion' ? 'accept' : 'decline';
		return await postquedApiRequest.call(
			this,
			'POST',
			`${base}/suggestions/${suggestionId}/${action}`,
			{ workspaceId, ...pin },
		);
	}

	if (operation === 'publish') {
		const dispatchAt = scheduledTime.call(this, itemIndex);
		return await postquedApiRequest.call(this, 'POST', `${base}/publish-draft`, {
			workspaceId,
			...pin,
			...(dispatchAt ? { dispatchAt } : {}),
		});
	}

	if (operation === 'publishApproved') {
		const dispatchAt = scheduledTime.call(this, itemIndex);
		if (dispatchAt) {
			return await postquedApiRequest.call(this, 'POST', `${base}/schedule`, {
				workspaceId,
				...pin,
				dispatchAt,
			});
		}
		return await postquedApiRequest.call(this, 'POST', `${base}/publish`, { workspaceId, ...pin });
	}

	const reviewPaths: Record<string, string> = {
		addComment: 'comments',
		approve: 'approve',
		requestChanges: 'request-changes',
		submit: 'submit',
	};
	const path = reviewPaths[operation];
	if (path) {
		const comment =
			operation === 'addComment' || operation === 'requestChanges'
				? (this.getNodeParameter('comment', itemIndex) as string)
				: (options.comment as string | undefined);
		return await postquedApiRequest.call(this, 'POST', `${base}/${path}`, {
			workspaceId,
			...pin,
			...(comment ? { comment } : {}),
		});
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
