import { ComponentType, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/hooks/useAuthStore';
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

  useEffect(() => {
    init();
  }, [init]);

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
