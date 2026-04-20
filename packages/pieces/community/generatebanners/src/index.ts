import { PieceAuth, createPiece } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { renderTemplate } from './lib/actions/renderTemplate.action';
import { generatebannersAuth } from './lib/auth';

const markdownDescription = `
To obtain your GenerateBanners public and secret API Keys, you can follow the steps below:

1. Go to the [GenerateBanners homepage](https://www.generatebanners.com/).
2. Sign up or log in into your account.
3. Go to your [account page](https://www.generatebanners.com/app/account).
4. The public and secret API keys are now displayed, copy them one by one into the right OpenPieces fields.
`;

export const generatebanners = createPiece({
  displayName: 'GenerateBanners',
  description: 'Image generation API for banners and social media posts',

  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/generatebanners.png',
  categories: [PieceCategory.CONTENT_AND_FILES],
  authors: ["tpatel","kishanprmr","khaledmashaly","abuaboud"],
  auth: generatebannersAuth,
  actions: [renderTemplate],
  triggers: [],
});
