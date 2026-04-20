import { createPiece, PieceAuth } from '@openpieces/pieces-framework';
import { PieceCategory } from '@openpieces/shared';
import { newSubmissionTrigger } from './lib/triggers/new-submission.trigger';

export const formspark = createPiece({
  displayName: 'Formspark',
  auth: PieceAuth.None(),
  categories: [PieceCategory.FORMS_AND_SURVEYS],
  minimumSupportedRelease: '0.36.1',
  logoUrl: '/cdn/pieces/formspark.png',
  authors: ['kishanprmr'],
  actions: [],
  triggers: [newSubmissionTrigger],
});
