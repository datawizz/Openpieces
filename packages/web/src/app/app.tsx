import { isNil } from '@activepieces/shared';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { t } from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { ApErrorDialog } from '@/components/custom/ap-error-dialog/ap-error-dialog';
import { useApErrorDialogStore } from '@/components/custom/ap-error-dialog/ap-error-dialog-store';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { internalErrorToast, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { api } from '@/lib/api';

import { InitialDataGuard } from './components/initial-data-guard';
import { ApRouter } from './guards';

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.meta?.showErrorDialog) {
        const { openDialog } = useApErrorDialogStore.getState();
        openDialog({
          title: t('Failed to load data'),
          description: t(
            'Something went wrong while loading your data. Your data is safe — please try again by refreshing the page.',
          ),
          error: {
            queryKey: query.queryKey,
            details: api.isError(error) ? error.response?.data : String(error),
          },
        });
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (err: Error, _, __, mutation) => {
      if (isNil(mutation.options.onError)) {
        internalErrorToast();
      }
    },
  }),
});

export function App() {
  const { i18n } = useTranslation();
  return (
    <QueryClientProvider client={queryClient}>
      <InitialDataGuard>
        <TooltipProvider>
          <React.Fragment key={i18n.language}>
            <ThemeProvider storageKey="vite-ui-theme">
              <ApRouter />
              <Toaster position="bottom-right" />
              <ApErrorDialog />
            </ThemeProvider>
          </React.Fragment>
        </TooltipProvider>
      </InitialDataGuard>
    </QueryClientProvider>
  );
}

export default App;
