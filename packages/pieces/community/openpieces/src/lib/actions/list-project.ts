import { createAction } from '@openpieces/pieces-framework';
import {
  AuthenticationType,
  httpClient,
  HttpMethod,
} from '@openpieces/pieces-common';
import { openPieceAuth } from '../auth';

export const listProject = createAction({
  name: 'list_project',
  auth: openPieceAuth,
  displayName: 'List Projects',
  description: 'List all projects',
  props: {},
  async run({ auth }) {
    const response = await httpClient.sendRequest<string[]>({
      method: HttpMethod.GET,
      url: `${auth.props.baseApiUrl}/projects`,
      authentication: {
        type: AuthenticationType.BEARER_TOKEN,
        token: auth.props.apiKey,
      },
    });

    return response.body;
  },
});
