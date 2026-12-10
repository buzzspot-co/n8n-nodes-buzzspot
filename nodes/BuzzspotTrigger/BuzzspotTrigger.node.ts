import type {
	IDataObject,
	IHookFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes } from 'n8n-workflow';

export class BuzzspotTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Buzzspot Trigger',
		name: 'buzzspotTrigger',
		icon: { light: 'file:buzzspot.svg', dark: 'file:buzzspot.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description:
			'Starts the workflow when a Buzzspot AI Assistant event occurs (lead captured, chat closed, human handoff, or conversation started)',
		defaults: {
			name: 'Buzzspot Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'buzzspotApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Assistant Name or ID',
				name: 'assistantId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getAssistants',
				},
				required: true,
				default: '',
				description:
					'The Buzzspot AI Assistant to monitor. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				required: true,
				default: 'lead_captured',
				options: [
					{
						name: 'Chat Closed',
						value: 'chat_closed',
						description: 'Triggers when a chat session ends or is closed',
					},
					{
						name: 'Conversation Started',
						value: 'conversation_started',
						description: 'Triggers when a new chat conversation begins',
					},
					{
						name: 'Human Handoff',
						value: 'human_handoff',
						description: 'Triggers when a visitor requests or is routed to a human agent',
					},
					{
						name: 'Lead Captured',
						value: 'lead_captured',
						description: 'Triggers when the assistant captures a visitor email or phone number',
					},
				],
				description: 'The Buzzspot event that triggers this workflow',
			},
		],
	};

	methods = {
		loadOptions: {
			async getAssistants(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const credentials = await this.getCredentials('buzzspotApi');
				const baseUrl = (credentials.baseUrl as string).replace(/\/+$/, '');

				const options: IHttpRequestOptions = {
					method: 'GET',
					url: `${baseUrl}/automations.php`,
					qs: {
						action: 'auth',
					},
					json: true,
				};

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'buzzspotApi',
					options,
				)) as IDataObject;

				const assistants = (response.assistants as IDataObject[]) || [];
				return assistants.map((assistant) => {
					const domain = assistant.allowed_domain ? ` (${assistant.allowed_domain})` : '';
					return {
						name: `${assistant.name}${domain}`,
						value: String(assistant.id),
					};
				});
			},
		},
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const event = this.getNodeParameter('event') as string;
				const assistantId = Number(this.getNodeParameter('assistantId'));

				const credentials = await this.getCredentials('buzzspotApi');
				const baseUrl = (credentials.baseUrl as string).replace(/\/+$/, '');

				const options: IHttpRequestOptions = {
					method: 'GET',
					url: `${baseUrl}/automations.php`,
					qs: {
						action: 'subscriptions',
					},
					json: true,
				};

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'buzzspotApi',
					options,
				)) as IDataObject;

				const subscriptions = (response.subscriptions as IDataObject[]) || [];
				for (const sub of subscriptions) {
					if (
						sub.target_url === webhookUrl &&
						sub.event === event &&
						Number(sub.org_id) === assistantId &&
						sub.is_active === true
					) {
						webhookData.subscriptionId = sub.id;
						return true;
					}
				}

				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const event = this.getNodeParameter('event') as string;
				const assistantId = Number(this.getNodeParameter('assistantId'));

				const credentials = await this.getCredentials('buzzspotApi');
				const baseUrl = (credentials.baseUrl as string).replace(/\/+$/, '');

				const options: IHttpRequestOptions = {
					method: 'POST',
					url: `${baseUrl}/automations.php`,
					qs: {
						action: 'subscribe',
					},
					body: {
						event,
						target_url: webhookUrl,
						org_id: assistantId,
						platform: 'n8n',
					},
					json: true,
				};

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'buzzspotApi',
					options,
				)) as IDataObject;

				if (response.subscription_id === undefined && response.id === undefined) {
					return false;
				}

				webhookData.subscriptionId = response.subscription_id ?? response.id;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const subscriptionId = webhookData.subscriptionId;

				if (subscriptionId !== undefined) {
					const credentials = await this.getCredentials('buzzspotApi');
					const baseUrl = (credentials.baseUrl as string).replace(/\/+$/, '');

					const options: IHttpRequestOptions = {
						method: 'DELETE',
						url: `${baseUrl}/automations.php`,
						qs: {
							action: 'unsubscribe',
							subscription_id: subscriptionId as string | number,
						},
						json: true,
					};

					try {
						await this.helpers.httpRequestWithAuthentication.call(this, 'buzzspotApi', options);
					} catch (error) {
						throw new NodeApiError(this.getNode(), error as JsonObject);
					}

					delete webhookData.subscriptionId;
				}

				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const bodyData = this.getBodyData();

		return {
			workflowData: [this.helpers.returnJsonArray(bodyData)],
		};
	}
}
