import { createPiece } from '@openpieces/pieces-framework';
import { renderTemplate } from './actions/renderTemplate.action';
import { PieceCategory } from '@openpieces/shared';
import { generatebannersAuth } from './src/index';
export const generatebanners = createPiece({
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/generatebanners.png',
  authors: ['tpatel'],
  categories: [PieceCategory.MARKETING],
  actions: [renderTemplate],
  displayName: 'GenerateBanners',
  triggers: [],
  auth: generatebannersAuth,
});
