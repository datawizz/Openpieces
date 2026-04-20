import { createAction } from '@openpieces/pieces-framework';
import { HttpMethod } from '@openpieces/pieces-common';
import { sendItAuth } from '../auth';
import { sendItRequest } from '../common';

export const listAccounts = createAction({
  auth: sendItAuth,
  name: 'list_accounts',
  displayName: 'List Connected Accounts',
  description: 'Get a list of connected social media accounts',
  props: {},
  async run(context) {
    return await sendItRequest(
      context.auth.secret_text,
      HttpMethod.GET,
      '/accounts'
    );
  },
});
