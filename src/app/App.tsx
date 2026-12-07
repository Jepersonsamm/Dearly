import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/hooks/useAuthStore';
import { Navbar } from '@/components/layout/Navbar';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/features/landing/LandingPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { SettingsPage } from '@/features/auth/SettingsPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LettersListPage } from '@/features/letters/LettersListPage';
import { LetterEditorPage } from '@/features/letters/LetterEditorPage';
import { PublicLetterPage } from '@/features/letters/PublicLetterPage';
import { TemplatesPage } from '@/features/templates/TemplatesPage';
import { TemplatePreviewPage } from '@/features/templates/TemplatePreviewPage';
import { PricingPage } from '@/features/subscription/PricingPage';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function AppShell() {
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2C1E21]">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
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
