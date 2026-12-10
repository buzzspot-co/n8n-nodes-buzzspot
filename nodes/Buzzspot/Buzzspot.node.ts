import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

export class Buzzspot implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Buzzspot',
		name: 'buzzspot',
		icon: { light: 'file:buzzspot.svg', dark: 'file:buzzspot.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with Buzzspot AI Assistants, webhook subscriptions, and event samples',
		defaults: {
			name: 'Buzzspot',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'buzzspotApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Assistant',
						value: 'assistant',
					},
					{
						name: 'Webhook',
						value: 'webhook',
					},
				],
				default: 'assistant',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['assistant'],
					},
				},
				options: [
					{
						name: 'Get Account Info',
						value: 'getAccount',
						action: 'Get authenticated account details and assistants',
						description: 'Retrieve authenticated Buzzspot user details and assistants',
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many assistants',
						description: 'List many active AI Assistants in your Buzzspot account',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['webhook'],
					},
				},
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many webhook subscriptions',
						description: 'List many active webhook subscriptions for your account',
					},
					{
						name: 'Get Sample Payload',
						value: 'getSample',
						action: 'Get sample webhook payload',
						description: 'Retrieve a realistic sample payload for a Buzzspot event',
					},
					{
						name: 'Send Test Trigger',
						value: 'testTrigger',
						action: 'Send a test webhook trigger',
						description: 'Simulate and dispatch a test webhook event to a target URL',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['webhook'],
						operation: ['getSample', 'testTrigger'],
					},
				},
				options: [
					{
						name: 'Chat Closed',
						value: 'chat_closed',
					},
					{
						name: 'Conversation Started',
						value: 'conversation_started',
					},
					{
						name: 'Human Handoff',
						value: 'human_handoff',
					},
					{
						name: 'Lead Captured',
						value: 'lead_captured',
					},
				],
				default: 'lead_captured',
				description: 'The Buzzspot webhook event type',
			},
			{
				displayName: 'Assistant Name or ID',
				name: 'assistantId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getAssistants',
				},
				displayOptions: {
					show: {
						resource: ['webhook'],
						operation: ['testTrigger'],
					},
				},
				default: '',
				description:
					'The Buzzspot AI Assistant to simulate the trigger for. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Target URL',
				name: 'targetUrl',
				type: 'string',
				displayOptions: {
					show: {
						resource: ['webhook'],
						operation: ['testTrigger'],
					},
				},
				default: '',
				placeholder: 'https://example.com/webhook',
				description:
					'Optional webhook URL to receive the test payload. If left blank, dispatches to active subscriptions.',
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

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const credentials = await this.getCredentials('buzzspotApi');
		const baseUrl = (credentials.baseUrl as string).replace(/\/+$/, '');

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const resource = this.getNodeParameter('resource', itemIndex) as string;
				const operation = this.getNodeParameter('operation', itemIndex) as string;

				if (resource === 'assistant') {
					const options: IHttpRequestOptions = {
						method: 'GET',
						url: `${baseUrl}/automations.php`,
						qs: { action: 'auth' },
						json: true,
					};

					const response = (await this.helpers.httpRequestWithAuthentication.call(
						this,
						'buzzspotApi',
						options,
					)) as IDataObject;

					if (operation === 'getAll') {
						const assistants = (response.assistants as IDataObject[]) || [];
						for (const assistant of assistants) {
							returnData.push({
								json: assistant,
								pairedItem: { item: itemIndex },
							});
						}
					} else if (operation === 'getAccount') {
						returnData.push({
							json: response,
							pairedItem: { item: itemIndex },
						});
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`Unsupported assistant operation: ${operation}`,
							{ itemIndex },
						);
					}
				} else if (resource === 'webhook') {
					if (operation === 'getAll') {
						const options: IHttpRequestOptions = {
							method: 'GET',
							url: `${baseUrl}/automations.php`,
							qs: { action: 'subscriptions' },
							json: true,
						};

						const response = (await this.helpers.httpRequestWithAuthentication.call(
							this,
							'buzzspotApi',
							options,
						)) as IDataObject;

						const subscriptions = (response.subscriptions as IDataObject[]) || [];
						for (const sub of subscriptions) {
							returnData.push({
								json: sub,
								pairedItem: { item: itemIndex },
							});
						}
					} else if (operation === 'getSample') {
						const event = this.getNodeParameter('event', itemIndex) as string;
						const options: IHttpRequestOptions = {
							method: 'GET',
							url: `${baseUrl}/automations.php`,
							qs: {
								action: 'samples',
								event,
							},
							json: true,
						};

						const response = (await this.helpers.httpRequestWithAuthentication.call(
							this,
							'buzzspotApi',
							options,
						)) as IDataObject | IDataObject[];

						const samples = Array.isArray(response) ? response : [response];
						for (const sample of samples) {
							returnData.push({
								json: sample,
								pairedItem: { item: itemIndex },
							});
						}
					} else if (operation === 'testTrigger') {
						const event = this.getNodeParameter('event', itemIndex) as string;
						const assistantId = this.getNodeParameter('assistantId', itemIndex, '') as string;
						const targetUrl = this.getNodeParameter('targetUrl', itemIndex, '') as string;

						const body: IDataObject = {
							event,
						};
						if (assistantId) {
							body.org_id = Number(assistantId);
						}
						if (targetUrl) {
							body.target_url = targetUrl;
						}

						const options: IHttpRequestOptions = {
							method: 'POST',
							url: `${baseUrl}/automations.php`,
							qs: { action: 'test_trigger' },
							body,
							json: true,
						};

						const response = (await this.helpers.httpRequestWithAuthentication.call(
							this,
							'buzzspotApi',
							options,
						)) as IDataObject;

						returnData.push({
							json: response,
							pairedItem: { item: itemIndex },
						});
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`Unsupported webhook operation: ${operation}`,
							{ itemIndex },
						);
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unsupported resource: ${resource}`, {
						itemIndex,
					});
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: itemIndex },
					});
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject);
			}
		}

		return [returnData];
	}
}
