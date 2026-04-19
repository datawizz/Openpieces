import { isNil } from '@openpieces/shared';

import { OpAvatar } from '@/components/custom/op-avatar';

export const NoteFooter = ({ creatorId, isDragging }: NoteFooterProps) => {
  return (
    <div className="flex items-center justify-between gap-2 cursor-grabbing overflow-hidden">
      <div className="grow">
        {!isNil(creatorId) && (
          <OpAvatar
            size="xsmall"
            id={creatorId}
            includeName={true}
            hideHover={isDragging}
          />
        )}
      </div>
    </div>
  );
};
NoteFooter.displayName = 'NoteFooter';

type NoteFooterProps = {
  id: string;
  isDragging?: boolean;
  creatorId: string | null | undefined;
};
