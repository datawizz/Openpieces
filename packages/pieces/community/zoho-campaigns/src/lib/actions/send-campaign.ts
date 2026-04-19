import { propsValidation } from '@openpieces/pieces-common';
import { createAction } from '@openpieces/pieces-framework';
import { zohoCampaignsAuth, zohoCampaignsCommon } from '../common';

export const sendCampaign = createAction({
  auth: zohoCampaignsAuth,
  name: 'sendCampaign',
  displayName: 'Send Campaign',
  description: 'Send a campaign that has been created or cloned.',
  props: zohoCampaignsCommon.sendCampaignProperties(),
  async run({ auth, propsValue }) {
    const location = auth.props?.['location'] as string || 'zoho.com';
    const accessToken = auth.access_token;
    await propsValidation.validateZod(
      propsValue,
      zohoCampaignsCommon.sendCampaignSchema
    );
    const { campaignkey } = propsValue;
    return await zohoCampaignsCommon.sendCampaign({
      accessToken,
      location,
      campaignkey: campaignkey as string,
    });
  },
});
