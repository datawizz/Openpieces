import {
  createPiece,
  PieceAuth,
  Property,
} from '@openpieces/pieces-framework';
import { createProject } from './lib/actions/create-project';
import { listProject } from './lib/actions/list-project';
import { updateProject } from './lib/actions/update-project';
import { createCustomApiCallAction } from '@openpieces/pieces-common';
import { openPieceAuth } from './lib/auth';

const markdown = `
OpenPieces Platform API is available under the Platform Edition.
(https://www.openpieces.com/docs/admin-console/overview)

**Note**: The API Key is available in the Platform Dashboard.

`;

export const openpieces = createPiece({
  displayName: 'OpenPieces Platform',
  description: 'Open source no-code business automation',
  auth: openPieceAuth,
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/openpieces.png',
  authors: ['doskyft', 'abuaboud', 'AdamSelene'],
  actions: [
    createProject,
    updateProject,
    listProject,
    createCustomApiCallAction({
      baseUrl: (auth) => {
        return `${auth?.props.baseApiUrl}`;
      },
      auth: openPieceAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.props.apiKey}`,
      }),
    }),
  ],
  triggers: [],
});
