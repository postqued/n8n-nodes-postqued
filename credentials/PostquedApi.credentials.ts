import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PostquedApi implements ICredentialType {
	name = 'postquedApi';

	displayName = 'Postqued API';

	icon: Icon = { light: 'file:../icons/postqued.svg', dark: 'file:../icons/postqued.dark.svg' };

	documentationUrl = 'https://github.com/postqued/n8n-nodes-postqued?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'e.g. pq_xxxxxxxxxxxxxxxx',
			description: 'An API key from Settings > API keys in the Postqued app. Keys start with pq_.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			required: true,
			default: 'https://api.postqued.com',
			description:
				'The Postqued API address. Keep the default unless Postqued asked you to use a different environment.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			url: '/v2/mcp/context',
			method: 'GET',
		},
	};
}
