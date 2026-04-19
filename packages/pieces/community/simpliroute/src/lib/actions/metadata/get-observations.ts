import { createAction } from '@openpieces/pieces-framework';
import { httpClient, HttpMethod } from '@openpieces/pieces-common';
import { simplirouteAuth } from '../../auth';
import { API_BASE_URL, commonHeaders } from '../../common/constants';

export const get_observations = createAction({
    name: 'get_observations',
    auth: simplirouteAuth,
    displayName: 'Get Observations',
    description: 'Retrieve the list of observations available in the account.',
    props: {},
    async run(context) {
        const url = `${API_BASE_URL}/v1/routes/observations/`;
        const response = await httpClient.sendRequest({
            method: HttpMethod.GET,
            url,
            headers: {
                ...commonHeaders,
                'Authorization': `Token ${context.auth.secret_text}`
            }
        });
        return {
            status: response.status,
            data: response.body
        };
    },
});