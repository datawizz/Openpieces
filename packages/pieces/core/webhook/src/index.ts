import { createPiece, PieceAuth } from '@openpieces/pieces-framework';
import { catchWebhook } from './lib/triggers/catch-hook';
import { PieceCategory } from '@openpieces/shared';
import { returnResponse } from './lib/actions/return-response';
import { returnResponseAndWaitForNextWebhook } from './lib/actions/return-response-and-wait-for-next-webhook';

export const webhook = createPiece({
  displayName: 'Webhook',
  description: 'Receive HTTP requests and trigger flows using unique URLs.',
  auth: PieceAuth.None(),
  categories: [PieceCategory.CORE],
  minimumSupportedRelease: '0.82.0',
  logoUrl: '/cdn/pieces/new-core/webhooks.svg',
  authors: ['abuaboud', 'pfernandez98', 'kishanprmr','Abdul'],
  actions: [returnResponse,returnResponseAndWaitForNextWebhook],
  triggers: [catchWebhook],
});
