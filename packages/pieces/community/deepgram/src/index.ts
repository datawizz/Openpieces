import { createPiece } from '@openpieces/pieces-framework';
import { deepgramAuth } from './common/auth';
import { createSummaryAction } from './actions/create-summary';
import { createTranscriptionCallbackAction } from './actions/create-transcription';
import { listProjectsAction } from './actions/list-projects';
import { textToSpeechAction } from './actions/text-to-speech';
import { PieceCategory } from '@openpieces/shared';
import { createCustomApiCallAction } from '@openpieces/pieces-common';
import { BASE_URL } from './common/constants';

export const deepgramPiece = createPiece({
  displayName: 'Deepgram',
  logoUrl: '/cdn/pieces/deepgram.png',
  description:
    'Deepgram is an AI-powered speech recognition platform that provides real-time transcription, text-to-speech, and audio analysis capabilities.',
  categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE],
  minimumSupportedRelease: '0.30.0',
  authors: ['Ani-4x', 'kishanprmr'],
  auth: deepgramAuth,
  actions: [
    createSummaryAction,
    createTranscriptionCallbackAction,
    listProjectsAction,
    textToSpeechAction,
    createCustomApiCallAction({
      auth: deepgramAuth,
      baseUrl: () => BASE_URL,
      authMapping: async (auth) => {
        return {
          Authorization: `Token ${auth.secret_text}`,
        };
      },
    }),
  ],
  triggers: [],
});
