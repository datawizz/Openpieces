import { createCustomApiCallAction } from '@openpieces/pieces-common';
import {
  OAuth2PropertyValue,
  PieceAuth,
  createPiece,
} from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { typeformNewSubmission } from './lib/trigger/new-submission';

export const typeformAuth = PieceAuth.OAuth2({
  required: true,
  tokenUrl: 'https://api.typeform.com/oauth/token',
  authUrl: 'https://admin.typeform.com/oauth/authorize',
  scope: ['webhooks:write', 'forms:read'],
});

export const typeform = createPiece({
  displayName: 'Typeform',
  description: 'Create beautiful online forms and surveys',

  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/typeform.png',
  categories: [PieceCategory.FORMS_AND_SURVEYS],
  actions: [
    createCustomApiCallAction({
      baseUrl: () => 'https://api.typeform.com',
      auth: typeformAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.access_token}`,
      }),
    }),
  ],
  auth: typeformAuth,
  authors: ["ashrafsamhouri","kishanprmr","MoShizzle","khaledmashaly","abuaboud"],
  triggers: [typeformNewSubmission],
});
