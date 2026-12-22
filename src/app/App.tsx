import { ComponentType, Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/hooks/useAuthStore';
import { supabase } from '@/lib/supabase';
import { Navbar } from '@/components/layout/Navbar';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { ToastViewport } from '@/components/shared/ToastViewport';
import { AnnouncementBanner } from '@/components/shared/AnnouncementBanner';

function lazyPage<T extends Record<string, unknown>>(
  loader: () => Promise<T>,
  exportName: keyof T
) {
  return lazy(() =>
    loader().then((mod) => ({
      default: mod[exportName] as ComponentType,
    }))
  );
}

const LandingPage = lazyPage(() => import('@/features/landing/LandingPage'), 'LandingPage');
const LoginPage = lazyPage(() => import('@/features/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyPage(() => import('@/features/auth/RegisterPage'), 'RegisterPage');
const ResetPasswordPage = lazyPage(
  () => import('@/features/auth/ResetPasswordPage'),
  'ResetPasswordPage'
);
const SettingsPage = lazyPage(() => import('@/features/auth/SettingsPage'), 'SettingsPage');
const DashboardPage = lazyPage(
  () => import('@/features/dashboard/DashboardPage'),
  'DashboardPage'
);
const LettersListPage = lazyPage(
  () => import('@/features/letters/LettersListPage'),
  'LettersListPage'
);
const LetterEditorPage = lazyPage(
  () => import('@/features/letters/LetterEditorPage'),
  'LetterEditorPage'
);
const PublicLetterPage = lazyPage(
  () => import('@/features/letters/PublicLetterPage'),
  'PublicLetterPage'
);
const TemplatesPage = lazyPage(
  () => import('@/features/templates/TemplatesPage'),
  'TemplatesPage'
);
const TemplatePreviewPage = lazyPage(
  () => import('@/features/templates/TemplatePreviewPage'),
  'TemplatePreviewPage'
);
const PricingPage = lazyPage(
  () => import('@/features/subscription/PricingPage'),
  'PricingPage'
);
const ReferralPage = lazyPage(
  () => import('@/features/referral/ReferralPage'),
  'ReferralPage'
);
const AdminDashboardPage = lazyPage(
  () => import('@/features/admin/AdminDashboardPage'),
  'AdminDashboardPage'
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#6E5D60]">
      Memuat...
    </div>
  );
}

function AppShell() {
  const init = useAuthStore((s) => s.init);
  const profile = useAuthStore((s) => s.profile);
  const refreshSubscription = useAuthStore((s) => s.refreshSubscription);
  const location = useLocation();
  const lastSyncRef = useRef(0);

  useEffect(() => {
    init();
  }, [init]);

  // Refresh active subscription on route transitions (throttled to 2s)
  useEffect(() => {
    if (!profile?.id) return;
    const now = Date.now();
    if (now - lastSyncRef.current < 2000) return;
    lastSyncRef.current = now;
    refreshSubscription().catch(() => {});
  }, [location.pathname, profile?.id, refreshSubscription]);

  // Keep user's subscription & payment status in sync without manual browser refresh:
  // 1) Supabase Realtime (when enabled), 2) focus/visibilitychange, 3) cross-tab storage (Demo Mode), 4) 20s poll while visible
  useEffect(() => {
    if (!profile?.id) return;
    const userId = profile.id;

    const syncNow = (force = false) => {
      const now = Date.now();
      if (!force && now - lastSyncRef.current < 1500) return;
      lastSyncRef.current = now;
      refreshSubscription().catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['userPayments', userId] }).catch(() => {});
    };

    const handleFocus = () => syncNow(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncNow(false);
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'dearly_demo_db_v1') syncNow(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', handleStorage);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncNow(false);
      }
    }, 20_000);

    const channel = supabase
      ? supabase
          .channel(`user-sub-${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'subscriptions',
              filter: `user_id=eq.${userId}`,
            },
            () => syncNow(true)
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'payments',
              filter: `user_id=eq.${userId}`,
            },
            () => syncNow(true)
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(intervalId);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [profile?.id, refreshSubscription]);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2C1E21]">
      <Navbar />
      <AnnouncementBanner />
      <ToastViewport />
      <main>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/templates/:id/preview" element={<TemplatePreviewPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/letter/:token" element={<PublicLetterPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/letters"
              element={
                <ProtectedRoute>
                  <LettersListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/letters/create"
              element={
                <ProtectedRoute>
                  <LetterEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/letters/:id/edit"
              element={
                <ProtectedRoute>
                  <LetterEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/referrals"
              element={
                <ProtectedRoute>
                  <ReferralPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
