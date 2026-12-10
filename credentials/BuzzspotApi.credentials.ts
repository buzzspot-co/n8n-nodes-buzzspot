import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class BuzzspotApi implements ICredentialType {
	name = 'buzzspotApi';

	displayName = 'Buzzspot API';

	icon: Icon = { light: 'file:buzzspot.svg', dark: 'file:buzzspot.dark.svg' };

	documentationUrl = 'https://www.buzzspot.co/integrations';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your Buzzspot Automation API key. Generate or copy it from Account → Integrations in your Buzzspot dashboard.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://www.buzzspot.co/api/v1',
			required: true,
			description: 'Base URL for the Buzzspot Automations API.',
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
			baseURL: '={{$credentials.baseUrl}}',
			url: '/automations.php',
			qs: {
				action: 'auth',
			},
		},
	};
}
