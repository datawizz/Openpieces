import { t } from 'i18next';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { flagsHooks } from '@/hooks/flags-hooks';
import { authenticationSession } from '@/lib/authentication-session';

const HomeButton = () => {
  const branding = flagsHooks.useWebsiteBranding();
  return (
    <Tooltip>
      <Link to={authenticationSession.appendProjectRoutePrefix('/flows')}>
        <TooltipTrigger asChild>
          <Button variant="ghost" size={'icon'} className="size-10">
            <img
              className="h-5 w-5 object-contain"
              src={branding.logos.logoIconUrl}
              alt={branding.websiteName}
            />
          </Button>
        </TooltipTrigger>
      </Link>
      <TooltipContent side="bottom">{t('Go to Dashboard')}</TooltipContent>
    </Tooltip>
  );
};

HomeButton.displayName = 'HomeButton';

export { HomeButton };
