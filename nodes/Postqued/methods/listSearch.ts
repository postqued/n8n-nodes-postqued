import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchItems,
	INodeListSearchResult,
} from 'n8n-workflow';
import { encodePath, postquedApiRequest } from '../GenericFunctions';
import {
	accountLabel,
	currentWorkspaceId,
	fetchAccounts,
	matchesFilter,
	platformName,
} from './shared';

const operationPlatforms: Record<string, string> = {
	getTikTokCreatorInfo: 'tiktok',
	searchInstagramAudio: 'instagram',
	lookUpInstagramAccount: 'instagram',
	searchLinkedInCompanies: 'linkedin',
	getPinterestBoards: 'pinterest',
	searchMastodonAccounts: 'mastodon',
	getTikTokVideos: 'tiktok',
};

export async function searchWorkspaces(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = await postquedApiRequest.call(this, 'GET', '/v2/mcp/context');
	const organizations = (response.organizations as IDataObject[] | undefined) ?? [];
	const showOrganization = organizations.length > 1;
	const results: INodeListSearchItems[] = [];
	for (const organization of organizations) {
		for (const workspace of (organization.workspaces as IDataObject[] | undefined) ?? []) {
			const name = showOrganization
				? `${String(workspace.name)} (${String(organization.name)})`
				: String(workspace.name);
			if (!matchesFilter(name, filter)) continue;
			results.push({ name, value: String(workspace.id) });
		}
	}
	return { results };
}

export async function searchAccounts(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const resource = this.getCurrentNodeParameter('resource') as string;
	const operation = this.getCurrentNodeParameter('operation') as string;
	const platform = operationPlatforms[operation];
	const accounts = await fetchAccounts.call(this);
	const results = accounts
		.filter((account) => !platform || account.platform === platform)
		.filter(
			(account) =>
				resource !== 'analytics' ||
				operation !== 'getPostMetrics' ||
				account.capabilities?.analytics === true,
		)
		.map((account) => ({ name: accountLabel(account), value: account.id }))
		.filter((entry) => matchesFilter(entry.name, filter));
	return { results };
}

export async function searchApprovals(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = (await postquedApiRequest.call(this, 'GET', '/v2/posts', undefined, {
		workspaceId: currentWorkspaceId.call(this),
	})) as unknown as IDataObject[];
	const results = (Array.isArray(response) ? response : [])
		.map((post) => ({
			name: `${String(post.title)} (${String(post.status)})`,
			value: String(post.id),
		}))
		.filter((entry) => matchesFilter(entry.name, filter));
	return { results };
}

export async function searchClientReviews(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const response = (await postquedApiRequest.call(this, 'GET', '/v2/client-reviews', undefined, {
		workspaceId: currentWorkspaceId.call(this),
	})) as unknown as IDataObject[];
	const results = (Array.isArray(response) ? response : [])
		.map((review) => ({
			name: `${String(review.title)} (${String(review.status)})`,
			value: String(review.id),
		}))
		.filter((entry) => matchesFilter(entry.name, filter));
	return { results };
}

export async function searchMedia(
	this: ILoadOptionsFunctions,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const page = paginationToken ? Number(paginationToken) : 1;
	const response = await postquedApiRequest.call(this, 'GET', '/v2/content', undefined, {
		workspaceId: currentWorkspaceId.call(this),
		search: filter,
		page: String(page),
	});
	const content = (response.content as IDataObject[] | undefined) ?? [];
	const pagination = (response.pagination as IDataObject | undefined) ?? {};
	const results = content.map((asset) => ({
		name: `${String(asset.filename ?? asset.id)} (${String(asset.mediaType)})`,
		value: String(asset.id),
		url: typeof asset.url === 'string' ? asset.url : undefined,
	}));
	const hasMore = Number(pagination.page ?? page) < Number(pagination.pages ?? page);
	return { results, paginationToken: hasMore ? String(page + 1) : undefined };
}

export async function searchPosts(
	this: ILoadOptionsFunctions,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const response = await postquedApiRequest.call(this, 'GET', '/v2/publish', undefined, {
		workspaceId: currentWorkspaceId.call(this),
		cursor: paginationToken,
	});
	const posts = (response.posts as IDataObject[] | undefined) ?? [];
	const seen = new Set<string>();
	const results: INodeListSearchItems[] = [];
	for (const post of posts) {
		const publishId = String(post.publishId);
		if (seen.has(publishId)) continue;
		seen.add(publishId);
		const when = post.dispatchAt ?? post.publishCreatedAt;
		const name = `${String(post.caption)} (${String(when)})`;
		if (!matchesFilter(name, filter)) continue;
		results.push({ name, value: publishId });
	}
	const nextCursor = response.nextCursor;
	return {
		results,
		paginationToken: typeof nextCursor === 'string' ? nextCursor : undefined,
	};
}

export async function searchPlatformPosts(
	this: ILoadOptionsFunctions,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const response = await postquedApiRequest.call(this, 'GET', '/v2/publish', undefined, {
		workspaceId: currentWorkspaceId.call(this),
		cursor: paginationToken,
	});
	const posts = (response.posts as IDataObject[] | undefined) ?? [];
	const results = posts
		.map((post) => ({
			name: `${platformName(String(post.platform))}: ${String(post.caption)} (${String(post.status)})`,
			value: String(post.targetId),
			url: typeof post.externalUrl === 'string' ? post.externalUrl : undefined,
		}))
		.filter((entry) => matchesFilter(entry.name, filter));
	const nextCursor = response.nextCursor;
	return {
		results,
		paginationToken: typeof nextCursor === 'string' ? nextCursor : undefined,
	};
}

export async function searchMembers(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const workspaceId = currentWorkspaceId.call(this);
	const response = await postquedApiRequest.call(
		this,
		'GET',
		`/v2/workspaces/${encodePath(workspaceId)}/collaborators`,
	);
	const members = (response.members as IDataObject[] | undefined) ?? [];
	const results = members
		.map((member) => ({
			name: `${String(member.name)} (${String(member.email)})`,
			value: String(member.userId),
		}))
		.filter((entry) => matchesFilter(entry.name, filter));
	return { results };
}

export async function searchPostReviewers(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const workspaceId = currentWorkspaceId.call(this);
	const postId = this.getCurrentNodeParameter('approvalId', { extractValue: true }) as
		| string
		| undefined;
	if (!postId) return { results: [] };
	const response = await postquedApiRequest.call(
		this,
		'GET',
		`/v2/posts/${encodePath(postId)}/reviewers`,
		undefined,
		{ workspaceId },
	);
	const reviewers = (response.reviewers as IDataObject[] | undefined) ?? [];
	const results = reviewers
		.map((reviewer) => ({
			name: `${String(reviewer.name)} (${String(reviewer.email)})`,
			value: String(reviewer.userId),
		}))
		.filter((entry) => matchesFilter(entry.name, filter));
	return { results };
}
