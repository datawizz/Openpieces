import { PieceAuth, createPiece } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { delayForAction } from './lib/actions/delay-for-action';
import { delayUntilAction } from './lib/actions/delay-until-action';

export const delay = createPiece({
  displayName: 'Delay',
  description: 'Use it to delay the execution of the next action',
  minimumSupportedRelease: '0.82.0',
  logoUrl: '/cdn/pieces/new-core/delay.svg',
  authors: ["Nilesh","kishanprmr","MoShizzle","Abdul","khaledmashaly","abuaboud"],
  categories: [PieceCategory.CORE, PieceCategory.FLOW_CONTROL],
  auth: PieceAuth.None(),
  actions: [
    delayForAction, // Delay for a fixed duration
    delayUntilAction, // Takes a timestamp parameter instead of duration
  ],
  triggers: [],
});
