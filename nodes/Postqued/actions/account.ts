import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
	compact,
	encodePath,
	getLocatorValue,
	postquedApiRequest,
	sliceToLimit,
} from '../GenericFunctions';
import { simplifyAccount } from './simplify';

const lookups: Record<string, { path: string; listKey?: string; query: (f: IExecuteFunctions, i: number) => IDataObject }> = {
	getTikTokCreatorInfo: { path: 'creator-info', query: () => ({}) },
	searchInstagramAudio: {
		path: 'instagram/audio',
		listKey: 'audio',
		query: (f, i) => ({ type: f.getNodeParameter('audioType', i) }),
	},
	lookUpInstagramAccount: {
		path: 'instagram/business-discovery',
		query: (f, i) => ({ username: (f.getNodeParameter('username', i) as string).replace(/^@/, '') }),
	},
	searchLinkedInCompanies: {
		path: 'linkedin/companies',
		listKey: 'companies',
		query: (f, i) => ({ query: f.getNodeParameter('query', i, '') }),
	},
	getPinterestBoards: { path: 'pinterest/boards', listKey: 'boards', query: () => ({}) },
	searchMastodonAccounts: {
		path: 'mastodon/accounts',
		listKey: 'accounts',
		query: (f, i) => ({ query: f.getNodeParameter('query', i, '') }),
	},
};

export async function executeAccount(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'getAll') {
		const response = await postquedApiRequest.call(this, 'GET', '/v2/integrations', undefined, {
			workspaceId,
		});
		const accounts = sliceToLimit.call(
			this,
			(response.accounts as IDataObject[] | undefined) ?? [],
			itemIndex,
		);
		const simplify = this.getNodeParameter('simplify', itemIndex, true) as boolean;
		return simplify ? accounts.map(simplifyAccount) : accounts;
	}

	if (operation === 'getConnectLink') {
		const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
		return await postquedApiRequest.call(
			this,
			'POST',
			'/v2/integrations',
			compact({
				workspaceId,
				platform: this.getNodeParameter('platform', itemIndex) as string,
				redirectAfter: additional.redirectAfter,
				instance: additional.instance,
				connectionMode: additional.connectionMode,
			}),
		);
	}

	if (operation === 'connectBluesky') {
		return await postquedApiRequest.call(this, 'POST', '/v2/integrations/bluesky/session', {
			workspaceId,
			identifier: this.getNodeParameter('identifier', itemIndex) as string,
			appPassword: this.getNodeParameter('appPassword', itemIndex) as string,
		});
	}

	const accountId = encodePath(getLocatorValue.call(this, 'accountId', itemIndex, 'Account'));

	if (operation === 'disconnect') {
		return await postquedApiRequest.call(
			this,
			'DELETE',
			`/v2/integrations/${accountId}`,
			undefined,
			{ workspaceId },
		);
	}

	const lookup = lookups[operation];
	if (lookup) {
		const options = this.getNodeParameter('options', itemIndex, {}) as IDataObject;
		const qs: IDataObject = { workspaceId, ...lookup.query(this, itemIndex) };
		if (options.limit !== undefined) qs.limit = String(options.limit);
		const response = await postquedApiRequest.call(
			this,
			'GET',
			`/v2/integrations/${accountId}/${lookup.path}`,
			undefined,
			qs,
		);
		if (lookup.listKey) return (response[lookup.listKey] as IDataObject[] | undefined) ?? [];
		return response;
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
