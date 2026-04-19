import { createAction, PieceAuth, Property } from '@openpieces/pieces-framework';
import { httpClient, HttpMethod } from '@openpieces/pieces-common';
import { MEMPOOL_API_BASE_URL } from '../../common';

export const getTransactionStatus = createAction({
 auth:PieceAuth.None(),
  name: 'get_transaction_status',
  displayName: 'Get Transaction Status',
  description: 'Get the confirmation status of a transaction',
  // category: 'Transactions',
  props: {
    txid: Property.ShortText({
      displayName: 'Transaction ID',
      description: 'The transaction ID to check status for',
      required: true,
    }),
  },
  async run({ propsValue }) {
    const response = await httpClient.sendRequest({
      method: HttpMethod.GET,
      url: `${MEMPOOL_API_BASE_URL}/api/tx/${propsValue.txid}/status`,
    });
    return response.body;
  },
});
