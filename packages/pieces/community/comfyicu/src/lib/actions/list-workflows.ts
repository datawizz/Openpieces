import { comfyIcuAuth } from '../auth';
import { createAction } from '@openpieces/pieces-framework';
import { comfyIcuApiCall } from '../common';
import { HttpMethod } from '@openpieces/pieces-common';

export const listWorkflowsAction = createAction({
  auth: comfyIcuAuth,
  name: 'list-workflows',
  displayName: 'List Workflows',
  description: 'Retrieves available workflows for execution.',
  props: {},
  async run(context) {
    const response = await comfyIcuApiCall({
      apiKey: context.auth,
      endpoint: '/workflows',
      method: HttpMethod.GET,
    });

    return response.body;
  },
});
