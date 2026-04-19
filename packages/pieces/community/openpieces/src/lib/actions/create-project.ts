import { createAction, Property } from '@openpieces/pieces-framework';
import {
  AuthenticationType,
  httpClient,
  HttpMethod,
} from '@openpieces/pieces-common';
import { openPieceAuth } from '../auth';

export const createProject = createAction({
  name: 'create_project',
  auth: openPieceAuth,
  displayName: 'Create Project',
  description: 'Create a new project',
  props: {
    display_name: Property.ShortText({
      displayName: 'Display Name',
      description: undefined,
      required: true,
    }),
  },
  async run({ propsValue, auth }) {
    const response = await httpClient.sendRequest<string[]>({
      method: HttpMethod.POST,
      url: `${auth.props.baseApiUrl}/projects`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: auth.props.apiKey,
      },
      body: {
        displayName: propsValue['display_name'],
      },
    });

    return response.body;
  },
});
