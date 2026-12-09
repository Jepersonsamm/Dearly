import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Crown, Eye, Lock, Mail, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { encodeUrlParam } from '@/lib/urlParam';
import {
  OCCASION_FILTERS,
  OccasionFilter,
  normalizeOccasionGroup,
} from '@/lib/occasions';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { CornerOrnaments, PaperGrainOverlay } from '@/components/shared/StationeryDecor';

export function TemplatesPage() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const navigate = useNavigate();
  const { profile, subscription } = useAuthStore();
  const [activeFilter, setActiveFilter] = useState<OccasionFilter>('all');

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.listTemplates(false),
  });

  const filteredTemplates =
    activeFilter === 'all'
      ? templates
      : templates.filter((tpl) => normalizeOccasionGroup(tpl.category) === activeFilter);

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
    navigate(`/letters/create?templateId=${encodeUrlParam(templateId)}`);
  };

  const shortFontLabel = (font: string) => {
    if (font === 'Cormorant Garamond') return 'Cormorant';
    if (font === 'Plus Jakarta Sans') return 'Jakarta Sans';
    return font;
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#FAF7F2] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-['Fraunces'] text-3xl font-semibold tracking-tight text-[#261B1E] sm:text-4xl lg:text-[42px] lg:leading-[50px]">
            {t('templates.title')}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5A4A4E] sm:text-[15px]">
            {t('templates.subtitle')}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {OCCASION_FILTERS.map((f) => {
            const selected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? 'bg-[#7A2840] text-white shadow-xs'
                    : 'border border-[#DFD4C7] bg-[#FFFDF9] text-[#5A4A4E] hover:border-[#7A2840]/50 hover:text-[#7A2840]'
                }`}
              >
                {isEn ? f.labelEn : f.labelId}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((tpl) => {
            const isVintage =
              tpl.design_config.paperStyle === 'paper-vintage' ||
              tpl.design_config.paperStyle === 'paper-midnight';
            const cardPaperBg = isVintage ? '#F5EAD8' : '#FFFDF9';
            const premiumPattern = tpl.is_premium
              ? tpl.design_config.ornament === 'stars'
                ? 'radial-gradient(rgba(197,155,72,0.28) 1.2px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)'
                : 'repeating-linear-gradient(135deg, rgba(197,155,72,0.12) 0px, rgba(197,155,72,0.12) 2px, transparent 2px, transparent 14px)'
              : undefined;

            return (
              <article
                key={tpl.id}
                className={`flex flex-col overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-1 ${
                  tpl.is_premium
                    ? 'border-2 border-[#C59B48]/70 bg-[#FFFDF9] shadow-md shadow-[#C59B48]/10 hover:shadow-lg'
                    : 'border border-[#EAE0D2] bg-[#FFFDF9] shadow-xs hover:shadow-md'
                }`}
              >
                {/* Top Envelope Swatch Area (Click to Preview) */}
                <Link
                  to={`/templates/${encodeUrlParam(tpl.id)}/preview`}
                  className="group relative flex h-52 items-center justify-center overflow-hidden px-6 py-7"
                  style={{
                    backgroundColor: tpl.design_config.envelopeColor,
                    backgroundImage: premiumPattern,
                    backgroundSize: tpl.is_premium
                      ? tpl.design_config.ornament === 'stars'
                        ? '22px 22px, 13px 13px'
                        : undefined
                      : undefined,
                    backgroundPosition: tpl.is_premium ? '0 0, 11px 11px' : undefined,
                  }}
                >
                  {/* Gold ribbon strip across Plus envelopes */}
                  {tpl.is_premium && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 top-1/2 h-4 -translate-y-1/2 bg-gradient-to-r from-[#C59B48]/20 via-[#F2D08A]/45 to-[#C59B48]/20"
                    />
                  )}

                  {/* Top-left subtle preview indicator on hover */}
                  <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#4A3B3E] opacity-0 shadow-xs transition group-hover:opacity-100">
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    {t('templates.previewShort')}
                  </span>

                  {/* Top-right Badge */}
                  <span
                    className={`absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold shadow-xs ${
                      tpl.is_premium
                        ? 'bg-gradient-to-r from-[#B59247] to-[#D4AF5A] text-white'
                        : 'bg-white/95 text-[#4A3B3E]'
                    }`}
                  >
                    {tpl.is_premium && <Lock className="h-3 w-3" aria-hidden="true" />}
                    {tpl.is_premium ? t('templates.premium') : t('templates.free')}
                  </span>

                  {/* Centered Mini Stationery Paper Card */}
                  <div
                    className={`relative flex w-56 flex-col items-center justify-center overflow-hidden rounded-xl px-5 py-5 text-center shadow-sm transition-transform duration-200 group-hover:scale-[1.03] ${
                      tpl.is_premium
                        ? 'border border-[#C59B48]/60 shadow-md'
                        : 'border border-black/10'
                    }`}
                    style={{
                      backgroundColor: cardPaperBg,
                      color: '#261B1E',
                    }}
                  >
                    {tpl.is_premium ? (
                      <>
                        <PaperGrainOverlay />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#C59B48]/45"
                        />
                        <CornerOrnaments
                          ornament={tpl.design_config.ornament}
                          color="#C59B48"
                        />
                        {/* Miniature gold-dashed stamp */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3.5 top-3.5 flex h-5 w-4 items-center justify-center rounded-xs border border-dashed border-[#C59B48] bg-[#FFFDF9] text-[6px] font-bold text-[#8C6821]"
                        >
                          ★
                        </span>
                      </>
                    ) : null}

                    <div
                      className={`relative mb-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-xs ${
                        tpl.is_premium ? 'ring-2 ring-[#C59B48]/60 ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: tpl.design_config.sealColor }}
                    >
                      <Mail className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                    </div>
                    <span
                      className="relative text-base leading-snug font-semibold"
                      style={{ fontFamily: tpl.design_config.fontFamily }}
                    >
                      {tpl.name}
                    </span>
                    <span className="relative mt-0.5 text-[11px] font-medium text-[#6E5D60]">
                      {shortFontLabel(tpl.design_config.fontFamily)}
                    </span>
                  </div>
                </Link>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A2840]">
                        {tpl.category}
                      </span>
                      {tpl.is_premium ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8C6821]">
                          <Sparkles className="h-3 w-3 text-[#C59B48]" />
                          Gold Foil &amp; Pita
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-[#8C7B7E]">
                          Klasik Minimalis
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 font-['Fraunces'] text-xl font-semibold text-[#261B1E]">
                      {tpl.name}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-[#5A4A4E]">
                      {tpl.description}
                    </p>

                    {tpl.is_premium && (
                      <p className="mt-3 rounded-lg bg-[#FAF5E8] px-2.5 py-1.5 text-[10px] font-medium text-[#7C5B19]">
                        ✦ Ornamen sudut foil · Perangko cap pos · Foto Polaroid · Catatan P.S.
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <Link
                      to={`/templates/${encodeUrlParam(tpl.id)}/preview`}
                      className="inline-flex items-center justify-center rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-3.5 py-2.5 text-xs font-semibold text-[#5A4A4E] transition hover:border-[#7A2840] hover:text-[#7A2840]"
                    >
                      {t('templates.previewShort')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleUseTemplate(tpl.id, tpl.is_premium)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white transition ${
                        tpl.is_premium && !isPlus
                          ? 'bg-gradient-to-r from-[#A88234] to-[#C59B48] hover:opacity-95'
                          : 'bg-[#7A2840] hover:bg-[#621E32]'
                      }`}
                    >
                      {tpl.is_premium && !isPlus && <Crown className="h-3.5 w-3.5" />}
                      {tpl.is_premium && !isPlus ? 'Dearly Plus' : t('templates.useTemplate')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
