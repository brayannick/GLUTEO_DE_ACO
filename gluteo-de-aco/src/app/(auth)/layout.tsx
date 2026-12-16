'use client';

import { ToastProvider } from '@/components/ui/Toast';
import { ReactNode, Suspense } from 'react';

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-3 border-primary border-t-transparent" aria-label="Carregando" />
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <Suspense fallback={<LoadingFallback />}>{children}</Suspense>
    </ToastProvider>
  );
}