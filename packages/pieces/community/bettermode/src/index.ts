import { createCustomApiCallAction } from '@openpieces/pieces-common';
import { createPiece } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { assignBadgeAction } from './lib/actions/assign-badge';
import { createDiscussionAction } from './lib/actions/create-discussion';
import { createQuestionAction } from './lib/actions/create-question';
import { revokeBadgeAction } from './lib/actions/revoke-badge';
import { bettermodeAuth } from './lib/auth';
import { getAuthToken } from './lib/api';

export const bettermode = createPiece({
  displayName: 'Bettermode',
  description: 'Feature-rich engagement platform. Browse beautifully designed templates, each flexible for precise customization to your needs.',
  auth: bettermodeAuth,
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/bettermode.png',
  categories: [PieceCategory.MARKETING],
  authors: ["joeworkman","kishanprmr","MoShizzle","abuaboud"],
  actions: [
    createDiscussionAction,
    createQuestionAction,
    assignBadgeAction,
    revokeBadgeAction,
    createCustomApiCallAction({
      baseUrl: (auth) => auth ? auth.props.region : '', // replace with the actual base URL
      auth: bettermodeAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${(await getAuthToken(auth.props)).token}`,
      }),
    }),
  ],
  triggers: [],
});

// Bettermode API docs: https://developers.bettermode.com/
