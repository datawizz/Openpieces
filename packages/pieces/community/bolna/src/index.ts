import { createPiece, PieceAuth } from '@openpieces/pieces-framework';
import { bolnaaiAuth } from './lib/common/auth';
import { makePhoneCall } from './lib/actions/make-phone-call';
import { callCompletionReport } from './lib/triggers/call-completion-report';
import { createCustomApiCallAction } from '@openpieces/pieces-common';

export const bolna = createPiece({
  displayName: 'Bolna AI',
  auth: bolnaaiAuth,
  minimumSupportedRelease: '0.36.1',
  logoUrl: '/cdn/pieces/bolna.png',
  authors: ['sanket-a11y'],
  actions: [
    makePhoneCall,
    createCustomApiCallAction({
      auth: bolnaaiAuth,
      baseUrl: () => 'https://api.bolna.ai',
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.secret_text}`,
      }),
    }),
  ],
  triggers: [callCompletionReport],
});
