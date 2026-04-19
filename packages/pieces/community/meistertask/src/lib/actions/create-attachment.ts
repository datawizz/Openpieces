import { meistertaskAuth } from '../auth';
import { meisterTaskCommon, makeRequest } from '../common/common';
import { createAction, Property } from '@openpieces/pieces-framework';
import { HttpMethod } from '@openpieces/pieces-common';
import { Project } from '@openpieces/shared';

export const createAttachment = createAction({
  auth: meistertaskAuth,
  name: 'create_attachment',
  displayName: 'Create Attachment',
  description: 'Creates a new attachment',
  props: {
    task_id: meisterTaskCommon.task_id,
    file_url: Property.File({
      displayName: 'File URL',
      description: 'URL of the file to attach',
      required: true,
    }),
    name: Property.ShortText({
      displayName: 'Attachment Name',
      required: false,
    }),
  },
  async run(context) {
    const token = context.auth.access_token;
    const { task_id, file_url, name } = context.propsValue;

    const body: any = { url: file_url };
    if (name) body.name = name;

    const response = await makeRequest(
      HttpMethod.POST,
      `/tasks/${task_id}/attachments`,
      token,
      body
    );

    return response.body;
  },
});