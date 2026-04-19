import { HttpMethod } from '@openpieces/pieces-common';
import { createAction } from '@openpieces/pieces-framework';
import { chatbaseAuth } from '../auth';
import { makeRequest } from '../common';

export const listChatbotsAction = createAction({
	auth: chatbaseAuth,
	name: 'list_chatbots',
	displayName: 'List All Chatbots',
	description: 'Retrieves a list of all chatbots.',
	props: {},

	async run(context) {
		const apiKey = context.auth.secret_text;

		const response = await makeRequest(apiKey, HttpMethod.GET, '/get-chatbots');

		return response;
	},
});
