import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Check, Crown } from 'lucide-react';
import { api } from '@/lib/api';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { formatCurrencyIDR } from '@/lib/utils';

export function PricingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, subscription, refreshSubscription } = useAuthStore();

  const { data: plans = [] } = useQuery({
    queryKey: ['plans'],
    queryFn: () => api.listPlans(),
  });

  const activePlanCode = isPlusSubscription(subscription) ? 'premium' : 'free';

  const handleUpgrade = async () => {
    if (!profile) {
      navigate('/register');
      return;
    }
    try {
      await api.simulateUpgradePremium(profile.id);
      await refreshSubscription();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="font-serif text-3xl font-bold text-[#2C1E21] sm:text-4xl">
          {t('pricing.title')}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-[#5C4B4E] sm:text-base">
          {t('pricing.subtitle')}
        </p>
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        {plans.map((plan) => {
          const isPremium = plan.code === 'premium';
          const isCurrent = activePlanCode === plan.code;
          const limits = plan.feature_limits;

          return (
            <div
              key={plan.id}
              className={`relative rounded-3xl border p-8 ${
                isPremium
                  ? 'border-[#8B2E46] bg-white shadow-lg shadow-[#8B2E46]/10'
                  : 'border-[#E5D7C6] bg-[#FFFDF8]'
              }`}
            >
              {isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#8B2E46] px-3 py-1 text-xs font-semibold text-white">
                  <Crown className="h-3.5 w-3.5 text-[#F2D08A]" />
                  Recommended
                </span>
              )}

              <h2 className="mt-4 font-serif text-2xl font-bold text-[#2C1E21]">{plan.name}</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-serif text-4xl font-bold text-[#2C1E21]">
                  {formatCurrencyIDR(plan.price, plan.currency)}
                </span>
                {plan.price > 0 && (
                  <span className="text-sm text-[#6E5D60]">{t('pricing.perMonth')}</span>
                )}
              </div>

              <ul className="mt-6 space-y-3 text-sm text-[#4A3B3E]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  {limits.max_letters < 0 ? 'Surat tanpa batas' : `Hingga ${limits.max_letters} surat`}
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  {isPremium
                    ? `Hingga ${limits.max_photos_per_letter} foto bingkai Polaroid + Washi Tape`
                    : `Maksimal ${limits.max_photos_per_letter} foto standar per surat`}
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  Pesan suara hingga {limits.max_voice_seconds} detik
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  {limits.premium_templates
                    ? 'Semua template Plus (Ornamen Gold Foil, Perangko Cap Pos, Watermark & Catatan P.S.)'
                    : 'Template klasik minimalis (tanpa ornamen foil & perangko)'}
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  {isPremium
                    ? 'Amplop pita satin, inner liner bermotif & efek kelopak/confetti'
                    : 'Amplop pembuka standar'}
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5B7065]" />
                  {limits.scheduled_send ? 'Musik Premium & pengiriman terjadwal' : 'Musik dasar & publikasi langsung'}
                </li>
              </ul>

              <div className="mt-8">
                {isCurrent ? (
                  <div className="w-full rounded-full border border-emerald-300 bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-800">
                    {t('pricing.currentPlan')}
                  </div>
                ) : isPremium ? (
                  <button
                    type="button"
                    onClick={handleUpgrade}
                    className="w-full rounded-full bg-[#8B2E46] py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
                  >
                    {t('pricing.upgradeBtn')}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
