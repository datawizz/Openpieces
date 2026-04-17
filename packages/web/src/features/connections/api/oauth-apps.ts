// TODO: Custom OAuth2 app config (allows self-hosted OAuth credentials per piece)
import { ApEdition, SeekPage } from '@activepieces/shared';

import { api } from '@/lib/api';

type OAuthApp = {
  id: string;
  pieceName: string;
  clientId: string;
};

type UpsertOAuth2AppRequest = {
  pieceName: string;
  clientId: string;
  clientSecret: string;
};

type ListOAuth2AppRequest = {
  limit?: number;
  cursor?: string;
};

export const oauthAppsApi = {
  listCloudOAuth2Apps(
    edition: ApEdition,
  ): Promise<Record<string, { clientId: string }>> {
    return api.get<Record<string, { clientId: string }>>(
      'https://secrets.activepieces.com/apps',
      {
        edition,
      },
    );
  },
  listPlatformOAuth2Apps(request: ListOAuth2AppRequest) {
    return api.get<SeekPage<OAuthApp>>('/v1/oauth-apps', request);
  },
  delete(credentialId: string) {
    return api.delete<void>(`/v1/oauth-apps/${credentialId}`);
  },
  upsert(request: UpsertOAuth2AppRequest) {
    return api.post<OAuthApp>('/v1/oauth-apps', request);
  },
};

export type { OAuthApp, UpsertOAuth2AppRequest, ListOAuth2AppRequest };
