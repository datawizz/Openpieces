import { PieceAuth } from '@openpieces/pieces-framework';
import { lemlistApiService } from './requests';
import { AppConnectionType } from '@openpieces/shared';

export const BASE_URL = 'https://api.lemlist.com/api';

export const lemlistAuth = PieceAuth.SecretText({
  displayName: 'Lemlist API Key',
  description: 'Enter your Lemlist API key',
  required: true,
  validate: async ({ auth }) => {
    try {
      await lemlistApiService.fetchTeams({
        secret_text: auth,
        type: AppConnectionType.SECRET_TEXT
      }).catch((err) => {
        throw err;
      });

      return {
        valid: true,
      };
    } catch (e: any) {
      return {
        valid: false,
        error: `Auth validation error: ${e.message}`,
      };
    }
  },
});

export const API_ENDPOINTS = {
  TEAM: '/team',
  HOOKS: '/hooks',
  CAMPAIGNS: '/campaigns',
  LEADS: '/leads',
  UNSUBSCRIBES: '/unsubscribes',
};
