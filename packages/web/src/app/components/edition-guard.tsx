import { OpEdition, OpFlagId } from '@openpieces/shared';

import { flagsHooks } from '@/hooks/flags-hooks';

type EditionGuardProps = {
  children: React.ReactNode;
  allowedEditions: OpEdition[];
};

const EditionGuard = ({ children, allowedEditions }: EditionGuardProps) => {
  const { data: edition } = flagsHooks.useFlag<OpEdition>(OpFlagId.EDITION);

  if (!edition || !allowedEditions.includes(edition)) {
    return null;
  }
  return children;
};

EditionGuard.displayName = 'EditionGuard';
export { EditionGuard };
