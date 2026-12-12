import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { parseJsonObject, postquedApiRequest } from '../GenericFunctions';

export async function getAccountPlatforms(
	this: IExecuteFunctions,
	workspaceId: string,
	cache: Map<string, Map<string, string>>,
): Promise<Map<string, string>> {
	const cached = cache.get(workspaceId);
	if (cached) return cached;
	const response = await postquedApiRequest.call(this, 'GET', '/v2/integrations', undefined, {
		workspaceId,
	});
	const platforms = new Map<string, string>();
	for (const account of (response.accounts as IDataObject[] | undefined) ?? []) {
		platforms.set(String(account.id), String(account.platform));
	}
	cache.set(workspaceId, platforms);
	return platforms;
}

export function platformFor(
	this: IExecuteFunctions,
	platforms: Map<string, string>,
	accountId: string,
	itemIndex: number,
): string {
	const platform = platforms.get(accountId);
	if (!platform) {
		throw new NodeOperationError(
			this.getNode(),
			`The account ${accountId} is not connected to this workspace`,
			{
				itemIndex,
				description: "Pick accounts from the list in 'Accounts', or check the workspace you chose",
			},
		);
	}
	return platform;
}

export function captionOverrides(collection: unknown): Map<string, string> {
	const overrides = new Map<string, string>();
	const values = ((collection as IDataObject | undefined)?.values as IDataObject[] | undefined) ?? [];
	for (const entry of values) {
		if (entry.accountId) overrides.set(String(entry.accountId), String(entry.caption ?? ''));
	}
	return overrides;
}

export function platformOptions(
	this: IExecuteFunctions,
	value: unknown,
	itemIndex: number,
): IDataObject {
	return parseJsonObject.call(this, value, 'Platform Options (JSON)', itemIndex);
}

export function optionsForPlatform(options: IDataObject, platform: string): IDataObject | undefined {
	const entry = options[platform] ?? (platform === 'twitter' ? options.x : undefined);
	if (entry && typeof entry === 'object' && !Array.isArray(entry)) return entry as IDataObject;
	return undefined;
}
