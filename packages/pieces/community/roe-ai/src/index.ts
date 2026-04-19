import { createPiece, PieceAuth } from '@openpieces/pieces-framework';
import { roeAiAuth } from './lib/common/auth';
import { runQuery } from './lib/actions/run-query';
import { runAgent } from './lib/actions/run-agent';
import { createCustomApiCallAction } from '@openpieces/pieces-common';
import { auth } from '@modelcontextprotocol/sdk/client/auth';

export const roeAi = createPiece({
  displayName: 'Roe AI',
  auth: roeAiAuth,
  minimumSupportedRelease: '0.36.1',
  logoUrl: '/cdn/pieces/roe-ai.png',
  authors: ['sanket-a11y'],
  actions: [
    runAgent,
    runQuery,
    createCustomApiCallAction({
      auth: roeAiAuth,
      baseUrl: () => 'https://api.roe-ai.com/v1',
      authMapping: async (auth) => {
        return {
          Authorization: `Bearer ${auth.props.apiKey}`,
        };
      },
    }),
  ],
  triggers: [],
});
