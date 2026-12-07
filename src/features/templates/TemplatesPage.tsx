import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Crown, Mail } from 'lucide-react';
import { api } from '@/lib/api';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';

export function TemplatesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, subscription } = useAuthStore();

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.listTemplates(false),
  });

  const isPlus = isPlusSubscription(subscription);

  const handleUseTemplate = (templateId: string, isPremium: boolean) => {
    if (!profile) {
      navigate('/register');
      return;
    }
    if (isPremium && !isPlus) {
      navigate('/pricing');
      return;
    }
    navigate(`/letters/create?templateId=${templateId}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <h1 className="font-serif text-3xl font-bold text-[#2C1E21] sm:text-4xl">
          {t('templates.title')}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#6E5D60]">{t('templates.subtitle')}</p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-[#E5D7C6] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* Visual envelope + paper swatch */}
            <div
              className="relative flex h-44 items-center justify-center p-6"
              style={{ backgroundColor: tpl.design_config.envelopeColor }}
            >
              <div
                className={`flex h-28 w-44 flex-col items-center justify-center rounded-xl border border-black/10 p-3 shadow-md ${tpl.design_config.paperStyle}`}
                style={{
                  fontFamily: tpl.design_config.fontFamily,
                  color: tpl.design_config.textColor,
                }}
              >
                <div
                  className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-full shadow-xs"
                  style={{ backgroundColor: tpl.design_config.sealColor }}
                >
                  <Mail className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="text-sm font-semibold">{tpl.name}</span>
                <span className="text-[11px] opacity-75">{tpl.design_config.fontFamily}</span>
              </div>

              <span
                className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  tpl.is_premium
                    ? 'bg-[#C59B48] text-white'
                    : 'bg-white/90 text-[#2C1E21]'
                }`}
              >
                {tpl.is_premium && <Crown className="h-3 w-3" />}
                {tpl.is_premium ? t('templates.premium') : t('templates.free')}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B2E46]">
                  {tpl.category}
                </span>
                <h2 className="mt-1 font-serif text-xl font-bold text-[#2C1E21]">{tpl.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C4B4E]">
                  {tpl.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleUseTemplate(tpl.id, tpl.is_premium)}
                className="mt-5 w-full rounded-full bg-[#8B2E46] py-2.5 text-xs font-semibold text-white transition hover:bg-[#6D2135]"
              >
                {tpl.is_premium && !isPlus ? 'Dearly Plus' : t('templates.useTemplate')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
