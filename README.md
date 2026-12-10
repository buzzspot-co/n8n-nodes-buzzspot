# @buzzspot/n8n-nodes-buzzspot

This is an n8n community node for [Buzzspot AI Assistant](https://www.buzzspot.co). It lets you connect Buzzspot AI Assistants to n8n workflows using real-time REST Hook triggers and API actions.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

## Installation

```
@buzzspot/n8n-nodes-buzzspot
```
Or follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

## Credentials

1. Log in to your [Buzzspot](https://www.buzzspot.co) account (Corporate or Enterprise plan required for automation API access).
2. Navigate to **Account → Integrations** and generate or copy your **Buzzspot API Key**.
3. In n8n, create a new **Buzzspot API** credential and paste your API key.
4. Keep the default **Base URL** (`https://www.buzzspot.co/api/v1`) unless using a custom environment.

## Operations

### Buzzspot Trigger

Starts a workflow automatically when an event happens in your selected Buzzspot AI Assistant:

- **Lead Captured** (`lead_captured`): Fires when an assistant captures a visitor's email or phone number.
- **Conversation Started** (`conversation_started`): Fires when a new chat session begins.
- **Human Handoff** (`human_handoff`): Fires when a visitor requests or is routed to a human agent.
- **Chat Closed** (`chat_closed`): Fires when a chat session ends or is closed.

### Buzzspot (Action Node)

- **Assistant → Get Many**: List all active AI Assistants in your Buzzspot account.
- **Assistant → Get Account Info**: Retrieve authenticated account details and assistants.
- **Webhook → Get Many**: List all active webhook subscriptions.
- **Webhook → Get Sample Payload**: Fetch realistic sample event payloads for mapping.
- **Webhook → Send Test Trigger**: Dispatch a test webhook event to verify your workflow.

## Compatibility

- Tested against n8n node API v1 (`n8nNodesApiVersion: 1`).
- Requires Node.js >= 20.19.

## Resources

- [Buzzspot Website](https://www.buzzspot.co)
- [Buzzspot Integrations](https://www.buzzspot.co/integrations)
- [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/#community-nodes)
