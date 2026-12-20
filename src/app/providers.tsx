'use client';
import { useEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { CookieConsentBanner } from '@/components/ui/CookieConsentBanner';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { NetworkStatusBanner } from '@/components/ui/NetworkStatusBanner';
import { MobileAppPrompt } from '@/components/ui/MobileAppPrompt';
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister';
import { useAuthStore } from '@/lib/hooks/use-auth-store';
import { createQueryClient } from '@/lib/query-client';
import { I18nProvider } from '@/lib/i18n';

const THEME_STORAGE_KEY = 'theme-preference';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());
  const rehydrate = useAuthStore((s) => s.rehydrate);

  useEffect(() => { rehydrate(); }, [rehydrate]);

  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <NetworkStatusBanner />
          <MobileAppPrompt
            iosUrl={process.env.NEXT_PUBLIC_IOS_APP_URL}
            androidUrl={process.env.NEXT_PUBLIC_ANDROID_APP_URL}
          />
          {children}
          <CookieConsentBanner />
        </ToastProvider>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </I18nProvider>
  );
}
