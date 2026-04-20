import { createCustomApiCallAction } from '@openpieces/pieces-common';
import {
  PieceAuth,
  Property,
  createPiece,
} from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { askLocalAI } from './lib/actions/send-prompt';

export const localaiAuth = PieceAuth.CustomAuth({
  props: {
    base_url: Property.ShortText({
      displayName: 'Server URL',
      description: 'LocalAI Instance URL',
      required: true,
    }),
    access_token: Property.ShortText({
      displayName: 'Access Token',
      description: 'LocalAI Access Token',
      required: false,
    }),
  },
  required: true,
});
export const openai = createPiece({
  displayName: 'LocalAI',
  description:
    'The free, Self-hosted, community-driven and local-first. Drop-in replacement for OpenAI running on consumer-grade hardware. No GPU required.',
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/localai.jpeg',
  categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE],
  auth: localaiAuth,
  actions: [
    askLocalAI,
    createCustomApiCallAction({
      baseUrl: (auth) => (auth)?.props.base_url ?? '',
      auth: localaiAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${
          auth.props.access_token || ''
        }`,
      }),
    }),
  ],
  authors: ["hkboujrida","kishanprmr","MoShizzle","abuaboud"],
  triggers: [],
});
