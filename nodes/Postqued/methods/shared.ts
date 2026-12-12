import type { IDataObject, ILoadOptionsFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { postquedApiRequest } from '../GenericFunctions';

export const platformNames: Record<string, string> = {
	bluesky: 'Bluesky',
	discord: 'Discord',
	facebook: 'Facebook',
	google_business: 'Google Business Profile',
	imap: 'IMAP',
	instagram: 'Instagram',
	line: 'LINE',
	linkedin: 'LinkedIn',
	mastodon: 'Mastodon',
	outlook: 'Outlook',
	pinterest: 'Pinterest',
	slack: 'Slack',
	telegram: 'Telegram',
	threads: 'Threads',
	tiktok: 'TikTok',
	tiktok_business: 'TikTok Business',
	twitter: 'X',
	whatsapp: 'WhatsApp',
	youtube: 'YouTube',
};

export function platformName(platform: string): string {
	return platformNames[platform] ?? platform;
}

export function currentWorkspaceId(this: ILoadOptionsFunctions): string {
	const value = this.getCurrentNodeParameter('workspace', { extractValue: true }) as
		| string
		| undefined;
	if (!value) {
		throw new NodeOperationError(this.getNode(), "Choose a workspace in 'Workspace' first");
	}
	return value;
}

export type ConnectedAccount = {
	id: string;
	platform: string;
	username: string;
	displayName: string | null;
	status: string;
	kind: string;
	capabilities?: { publishing?: boolean; analytics?: boolean };
};

export async function fetchAccounts(this: ILoadOptionsFunctions): Promise<ConnectedAccount[]> {
	const response = await postquedApiRequest.call(this, 'GET', '/v2/integrations', undefined, {
		workspaceId: currentWorkspaceId.call(this),
	});
	return ((response.accounts as IDataObject[] | undefined) ?? []) as unknown as ConnectedAccount[];
}

export function accountLabel(account: ConnectedAccount): string {
	const name = account.displayName || account.username;
	const suffix = account.status === 'reconnect_required' ? ', reconnect required' : '';
	return `${name} (${platformName(account.platform)}${suffix})`;
}

export function matchesFilter(value: string, filter?: string): boolean {
	if (!filter) return true;
	return value.toLowerCase().includes(filter.toLowerCase());
}
