import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Gift, Mail } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';

const registerSchema = z.object({
  displayName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  referralCode: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const refFromUrl = (searchParams.get('ref') || '').trim().toUpperCase();
  const setProfile = useAuthStore((s) => s.setProfile);
  const showToast = useToastStore((s) => s.showToast);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      referralCode: refFromUrl,
    },
  });

  const onSubmit = async (values: RegisterForm) => {
    setError(null);
    try {
      const lang = isEn ? 'en' : 'id';
      const profile = await api.signUp(values.email, values.password, values.displayName, lang);
      let finalProfile = profile;
      const cleanRef = (values.referralCode || '').trim().toUpperCase();
      if (cleanRef) {
        try {
          const refRes = await api.applyReferralCode(cleanRef);
          const refreshed = await api.getSessionProfile();
          if (refreshed) finalProfile = refreshed;
          showToast(
            isEn
              ? `Bonus +${refRes.bonus_slots_awarded} free letter slot unlocked from ${refRes.referrer_name}!`
              : `Bonus +${refRes.bonus_slots_awarded} slot surat gratis didapat dari ${refRes.referrer_name}!`,
            'success'
          );
        } catch (refErr) {
          showToast((refErr as Error).message, 'info');
        }
      }
      setProfile(finalProfile);
      showToast(
        t('auth.loginSuccessToast', {
          name: finalProfile.display_name || values.displayName,
          defaultValue: `Berhasil masuk! Selamat datang, ${finalProfile.display_name || values.displayName}.`,
        }),
        'success'
      );
      navigate('/dashboard');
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
          <h1 className="font-serif text-2xl font-bold text-[#2C1E21]">
            {t('auth.registerTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#6E5D60]">{t('auth.registerSubtitle')}</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
              {t('auth.displayName')}
            </label>
            <input
              type="text"
              {...register('displayName')}
              className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
              placeholder="Madeline"
            />
            {errors.displayName && (
              <p className="mt-1 text-xs text-rose-600">{errors.displayName.message}</p>
            )}
          </div>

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
            <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
              {t('auth.password')}
            </label>
            <input
              type="password"
              {...register('password')}
              className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
              placeholder="Minimal 6 karakter"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#5C4B4E]">
              <Gift className="h-3.5 w-3.5 text-[#8B2E46]" />
              {isEn ? 'Referral Code (optional)' : 'Kode Referral (opsional)'}
            </label>
            <input
              type="text"
              {...register('referralCode')}
              className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#8B2E46] focus:outline-none"
              placeholder="DEAR-XXXXXX"
            />
            {refFromUrl && (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                {isEn
                  ? 'Invite code applied! You’ll receive +1 bonus free letter slot.'
                  : 'Kode undangan terpasang! Kamu akan dapat +1 bonus slot surat gratis.'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#8B2E46] py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D2135] disabled:opacity-60"
          >
            {t('auth.submitRegister')}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6E5D60]">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-semibold text-[#8B2E46] hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
