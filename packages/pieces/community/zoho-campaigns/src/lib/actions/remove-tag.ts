import { propsValidation } from '@openpieces/pieces-common';
import { createAction } from '@openpieces/pieces-framework';
import { zohoCampaignsAuth, zohoCampaignsCommon } from '../common';

export const removeTag = createAction({
  auth: zohoCampaignsAuth,
  name: 'removeTag',
  displayName: 'Remove Tag',
  description: 'Remove a tag from a contact.',
  props: zohoCampaignsCommon.removeTagProperties,
  async run({ auth, propsValue }) {
    const location = auth.props?.['location'] as string || 'zoho.com';
    const accessToken = auth.access_token;
    await propsValidation.validateZod(
      propsValue,
      zohoCampaignsCommon.removeTagSchema
    );
    return await zohoCampaignsCommon.removeTag({
      accessToken,
      location,
      ...propsValue,
    });
  },
});
