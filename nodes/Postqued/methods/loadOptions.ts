import type { ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';
import { postquedApiRequest } from '../GenericFunctions';
import { accountLabel, fetchAccounts, platformName } from './shared';

const excludedConnectPlatforms = new Set([
	'bluesky',
	'imap',
	'line',
	'outlook',
	'telegram',
	'tiktok_business',
	'whatsapp',
]);

export async function getPublishingAccounts(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const accounts = await fetchAccounts.call(this);
	return accounts
		.filter((account) => account.capabilities?.publishing === true)
		.map((account) => ({ name: accountLabel(account), value: account.id }))
		.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getConnectPlatforms(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const response = await postquedApiRequest.call(this, 'GET', '/v2/integrations/platforms');
	const platforms = (response.platforms as string[] | undefined) ?? [];
	return platforms
		.filter((platform) => !excludedConnectPlatforms.has(platform))
		.map((platform) => ({ name: platformName(platform), value: platform }))
		.sort((a, b) => a.name.localeCompare(b.name));
}
