import { SeekPage, UserStatus } from '@activepieces/shared';

import { api } from '@/lib/api';

export const projectMembersApi = {
  list(request: ListProjectMembersRequestQuery) {
    return api.get<SeekPage<ProjectMemberWithUser>>(
      '/v1/project-members',
      request,
    );
  },
  update(memberId: string, request: UpdateProjectMemberRoleRequestBody) {
    return api.post<void>(`/v1/project-members/${memberId}`, request);
  },
  delete(id: string): Promise<void> {
    return api.delete<void>(`/v1/project-members/${id}`);
  },
};

export type ProjectMemberWithUser = {
  id: string;
  userId: string;
  projectId: string;
  projectRole: { name: string };
  user: {
    email: string;
    firstName: string;
    lastName: string;
    imageUrl?: string;
    status: UserStatus;
  };
};

export type ListProjectMembersRequestQuery = {
  projectId: string;
  projectRoleId: string | undefined;
  cursor: string | undefined;
  limit: number;
};

export type UpdateProjectMemberRoleRequestBody = {
  role: string;
};
