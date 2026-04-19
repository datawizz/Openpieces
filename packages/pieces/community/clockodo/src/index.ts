import {
  PieceAuth,
  Property,
  createPiece,
} from '@openpieces/pieces-framework';

import { PieceCategory } from '@openpieces/shared';
import actions from './lib/actions';
import triggers from './lib/triggers';
import { clockodoAuth } from './lib/auth';

export const clockodo = createPiece({
  displayName: 'Clockodo',
  description: 'Time tracking made easy',
  minimumSupportedRelease: '0.30.0',
  logoUrl: '/cdn/pieces/clockodo.png',
  categories: [PieceCategory.PRODUCTIVITY],
  authors: ["JanHolger","kishanprmr","MoShizzle","khaledmashaly","abuaboud"],
  auth: clockodoAuth,
  actions,
  triggers,
});
