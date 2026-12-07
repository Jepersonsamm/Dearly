import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/hooks/useAuthStore';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const signOut = useAuthStore((s) => s.signOut);

  const [checkingSession, setCheckingSession] = useState(Boolean(supabase));
  const [hasRecoverySession, setHasRecoverySession] = useState(!supabase);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || Boolean(session)) {
        setHasRecoverySession(true);
        setCheckingSession(false);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        setHasRecoverySession(true);
      }
      setCheckingSession(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError(t('auth.passwordMinLength'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setSubmitting(true);
    try {
      await api.updatePassword(password);
      await signOut();
      setDone(true);
      setTimeout(() => {
        navigate('/login', { replace: true, state: { passwordReset: true } });
      }, 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#E5D7C6] bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#8B2E46]/10 text-[#8B2E46]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#2C1E21]">
            {t('auth.resetPasswordTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#6E5D60]">{t('auth.resetPasswordSubtitle')}</p>
        </div>

        {checkingSession ? (
          <p className="py-6 text-center text-sm text-[#6E5D60]">{t('auth.verifyingResetLink')}</p>
        ) : !hasRecoverySession ? (
          <div className="space-y-4 text-center">
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-900">
              {t('auth.invalidResetLink')}
            </div>
            <Link
              to="/login"
              className="inline-flex rounded-full bg-[#8B2E46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
            >
              {t('auth.backToLogin')}
            </Link>
          </div>
        ) : done ? (
          <div className="space-y-3 rounded-2xl bg-emerald-50 p-5 text-center text-sm text-emerald-800">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
            <p className="font-semibold">{t('auth.passwordUpdated')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
                {t('auth.newPassword')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#8E7D80]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD3C3] py-2.5 pr-3.5 pl-10 text-sm focus:border-[#8B2E46] focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
                {t('auth.confirmNewPassword')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#8E7D80]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD3C3] py-2.5 pr-3.5 pl-10 text-sm focus:border-[#8B2E46] focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#8B2E46] py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D2135] disabled:opacity-60"
            >
              {submitting ? t('editor.saving') : t('auth.saveNewPassword')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
