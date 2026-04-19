import { createAction } from '@openpieces/pieces-framework';
import { HttpMethod } from '@openpieces/pieces-common';
import { heygenApiCall } from '../common/client';
import { heygenAuth } from '../common/auth';

export const listAvatarsAction = createAction({
  auth: heygenAuth,
  name: 'list_avatars',
  displayName: 'List Avatars',
  description: 'Retrieve a list of all available avatars.',
  props: {},
  async run({ auth }) {
    return await heygenApiCall({
      apiKey: auth.secret_text,
      method: HttpMethod.GET,
      resourceUri: '/avatars',
      apiVersion: 'v2',
    });
  },
});
