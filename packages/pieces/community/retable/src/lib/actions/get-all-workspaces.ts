import { createAction } from '@openpieces/pieces-framework';
import { HttpMethod, httpClient } from '@openpieces/pieces-common';

import { retableAuth } from '../..';
import { retableCommon } from '../common';

export const retableGetAllWorkspacesAction = createAction({
  auth: retableAuth,
  name: 'retable_get_workspaces',
  displayName: 'Get Workspaces',
  description: 'Gets all workspaces',
  props: {},
  async run(context) {
    return (
      await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${retableCommon.baseUrl}/workspace`,
        headers: {
          ApiKey: context.auth.secret_text,
        },
      })
    ).body;
  },
});
