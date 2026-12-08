import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const setProfile = useAuthStore((s) => s.setProfile);
  const showToast = useToastStore((s) => s.showToast);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const passwordResetSuccess = Boolean(
    (location.state as { passwordReset?: boolean } | null)?.passwordReset
  );

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setError(null);
    try {
      const profile = await api.signIn(values.email, values.password);
      setProfile(profile);
      showToast(
        t('auth.loginSuccessToast', {
          name: profile.display_name || profile.email || 'Writer',
          defaultValue: `Berhasil masuk! Selamat datang kembali, ${profile.display_name || 'Writer'}.`,
        }),
        'success'
      );
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const quickDemoLogin = async (email: string, password: string) => {
    setError(null);
    try {
      const profile = await api.signIn(email, password);
      setProfile(profile);
      showToast(
        t('auth.loginSuccessToast', {
          name: profile.display_name || profile.email || 'Writer',
          defaultValue: `Berhasil masuk! Selamat datang kembali, ${profile.display_name || 'Writer'}.`,
        }),
        'success'
      );
      navigate(profile.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReset = async () => {
    const email = getValues('email');
    if (!email) {
      setError('Masukkan email terlebih dahulu untuk reset password.');
      return;
    }
    try {
      await api.requestPasswordReset(email);
      setResetSent(true);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#E5D7C6] bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#8B2E46]/10 text-[#8B2E46]">
            <Mail className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#2C1E21]">{t('auth.loginTitle')}</h1>
          <p className="mt-1 text-sm text-[#6E5D60]">{t('auth.loginSubtitle')}</p>
        </div>

        {api.isDemoMode && (
          <div className="mb-6 rounded-2xl border border-[#C59B48]/30 bg-[#FAF6F0] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#8C6821]">
              <Sparkles className="h-3.5 w-3.5" />
              {t('auth.demoHint')}
            </p>
            <div className="mt-3 grid gap-2">
              <button
                type="button"
                onClick={() => quickDemoLogin('demo@dearly.app', 'dearly123')}
                className="w-full rounded-xl bg-[#8B2E46] px-3 py-2 text-xs font-semibold text-white hover:bg-[#6D2135]"
              >
                {t('auth.demoUserBtn')} (demo@dearly.app)
              </button>
              <button
                type="button"
                onClick={() => quickDemoLogin('admin@dearly.app', 'admin123')}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D8C9B8] bg-white px-3 py-2 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#8B2E46]" />
                {t('auth.demoAdminBtn')} (admin@dearly.app)
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        {resetSent && (
          <div className="mb-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {t('auth.resetSent')}
          </div>
        )}
        {passwordResetSuccess && (
          <div className="mb-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {t('auth.passwordResetLoginHint')}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
              {t('auth.email')}
            </label>
            <input
              type="email"
              {...register('email')}
              className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
              placeholder="nama@email.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#5C4B4E]">{t('auth.password')}</label>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-medium text-[#8B2E46] hover:underline"
              >
                {t('auth.forgotPassword')}
              </button>
            </div>
            <input
              type="password"
              {...register('password')}
              className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#8B2E46] py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D2135] disabled:opacity-60"
          >
            {t('auth.submitLogin')}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6E5D60]">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-[#8B2E46] hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      </div>
    </div>
  );
}
