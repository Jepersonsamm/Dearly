import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Cake,
  Crown,
  Eye,
  Flower2,
  Heart,
  Lock,
  Mail,
  MoonStar,
  PartyPopper,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { encodeUrlParam } from '@/lib/urlParam';
import {
  OCCASION_FILTERS,
  OccasionFilter,
  getOccasionSample,
  normalizeOccasionGroup,
} from '@/lib/occasions';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import {
  CornerOrnaments,
  EnvelopeFlapBackdrop,
  OccasionBackdropArt,
  PaperGrainOverlay,
} from '@/components/shared/StationeryDecor';
import { LetterTemplate } from '@/types';

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function getPaperSurface(paperStyle: LetterTemplate['design_config']['paperStyle']) {
  switch (paperStyle) {
    case 'paper-midnight':
      return { bg: '#1F1B24', text: '#F5EDE2', muted: '#C8B9A6', line: 'rgba(242,208,138,0.22)' };
    case 'paper-vintage':
      return { bg: '#F6ECD9', text: '#2C1E21', muted: '#6E5D60', line: 'rgba(139,46,70,0.14)' };
    case 'paper-sage':
      return { bg: '#F2F6F3', text: '#24352B', muted: '#526254', line: 'rgba(78,101,87,0.16)' };
    case 'paper-blush':
      return { bg: '#FDF2F4', text: '#2C1E21', muted: '#6E5D60', line: 'rgba(139,46,70,0.14)' };
    case 'paper-cream':
    default:
      return { bg: '#FFFDF8', text: '#261B1E', muted: '#6E5D60', line: 'rgba(139,46,70,0.12)' };
  }
}

function renderTemplateSealIcon(
  tpl: LetterTemplate,
  occasion: ReturnType<typeof normalizeOccasionGroup>
) {
  if (tpl.design_config.sealStyle === 'monogram') {
    return (
      <span className="font-['Cormorant_Garamond'] text-xs font-bold text-white">
        {(tpl.design_config.sealText?.trim() || 'D').slice(0, 2).toUpperCase()}
      </span>
    );
  }
  switch (occasion) {
    case 'Ulang Tahun':
      return <Cake className="h-4 w-4 text-white" aria-hidden="true" />;
    case 'Ucapan Selamat':
      return <Award className="h-4 w-4 text-white" aria-hidden="true" />;
    case 'Hari Raya':
      return <MoonStar className="h-4 w-4 text-white" aria-hidden="true" />;
    case 'Tahun Baru':
      return <PartyPopper className="h-4 w-4 text-white" aria-hidden="true" />;
    default:
      if (tpl.design_config.sealStyle === 'floral' || tpl.design_config.ornament === 'floral') {
        return <Flower2 className="h-4 w-4 text-white" aria-hidden="true" />;
      }
      if (tpl.design_config.sealStyle === 'star' || tpl.design_config.ornament === 'stars') {
        return <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />;
      }
      if (tpl.design_config.sealStyle === 'heart' || tpl.design_config.ornament === 'hearts') {
        return <Heart className="h-4 w-4 fill-current text-white" aria-hidden="true" />;
      }
      return <Mail className="h-4 w-4 text-white" aria-hidden="true" />;
  }
}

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
            const occasion = normalizeOccasionGroup(tpl.category);
            const sample = getOccasionSample(tpl.category, isEn);
            const surface = getPaperSurface(tpl.design_config.paperStyle);
            const darkEnvelope = isDarkHex(tpl.design_config.envelopeColor);
            const premiumPattern = tpl.is_premium
              ? tpl.design_config.ornament === 'stars'
                ? 'radial-gradient(rgba(197,155,72,0.32) 1.2px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)'
                : 'repeating-linear-gradient(135deg, rgba(197,155,72,0.14) 0px, rgba(197,155,72,0.14) 2px, transparent 2px, transparent 14px)'
              : 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.35), transparent 68%)';

            return (
              <article
                key={tpl.id}
                className={`flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1.5 ${
                  tpl.is_premium
                    ? 'border-2 border-[#C59B48]/75 bg-[#FFFDF9] shadow-lg shadow-[#C59B48]/12 hover:shadow-xl'
                    : 'border border-[#E5D7C6] bg-[#FFFDF9] shadow-sm hover:shadow-lg'
                }`}
              >
                {/* Top Envelope & Emerging Stationery Showcase */}
                <Link
                  to={`/templates/${encodeUrlParam(tpl.id)}/preview`}
                  className="group relative flex h-60 items-center justify-center overflow-hidden px-5 py-6"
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
                  <EnvelopeFlapBackdrop dark={darkEnvelope} />
                  <OccasionBackdropArt
                    occasion={occasion}
                    accentColor={tpl.design_config.sealColor}
                    dark={darkEnvelope}
                  />

                  {/* Gold satin ribbon strip across Plus envelopes */}
                  {tpl.is_premium && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 top-1/2 h-4 -translate-y-1/2 bg-gradient-to-r from-[#C59B48]/20 via-[#F2D08A]/50 to-[#C59B48]/20"
                    />
                  )}

                  {/* Top-left subtle preview indicator on hover */}
                  <span className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#4A3B3E] opacity-0 shadow-xs transition group-hover:opacity-100">
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    {t('templates.previewShort')}
                  </span>

                  {/* Top-right Plan Badge */}
                  <span
                    className={`absolute right-3.5 top-3.5 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${
                      tpl.is_premium
                        ? 'bg-gradient-to-r from-[#B59247] to-[#D4AF5A] text-white'
                        : 'bg-white/95 text-[#4A3B3E]'
                    }`}
                  >
                    {tpl.is_premium && <Lock className="h-3 w-3" aria-hidden="true" />}
                    {tpl.is_premium ? t('templates.premium') : t('templates.free')}
                  </span>

                  {/* Emerging Mini Stationery Letter Card */}
                  <div
                    className={`relative z-10 flex w-60 flex-col items-center justify-center overflow-hidden rounded-2xl px-5 py-4 text-center shadow-lg transition-transform duration-300 group-hover:-translate-y-2 group-hover:scale-[1.03] ${
                      tpl.is_premium
                        ? 'border border-[#C59B48]/65 shadow-xl'
                        : 'border border-black/10'
                    }`}
                    style={{
                      backgroundColor: surface.bg,
                      color: surface.text,
                    }}
                  >
                    <PaperGrainOverlay />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 rounded-xl border"
                      style={{
                        borderColor: tpl.is_premium
                          ? 'rgba(197, 155, 72, 0.5)'
                          : surface.line,
                      }}
                    />

                    {tpl.is_premium && (
                      <>
                        <CornerOrnaments
                          ornament={tpl.design_config.ornament}
                          color="#C59B48"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3 top-3 flex h-5 w-4 items-center justify-center rounded-xs border border-dashed border-[#C59B48] bg-[#FFFDF9]/90 text-[7px] font-bold text-[#8C6821]"
                        >
                          ★
                        </span>
                      </>
                    )}

                    {/* Embossed Wax Seal */}
                    <div
                      className={`relative mb-2 flex h-9 w-9 items-center justify-center rounded-full shadow-md ${
                        tpl.is_premium
                          ? 'ring-2 ring-[#F2D08A]/80 ring-offset-1'
                          : 'ring-2 ring-white/50'
                      }`}
                      style={{ backgroundColor: tpl.design_config.sealColor }}
                    >
                      {renderTemplateSealIcon(tpl, occasion)}
                    </div>

                    {/* Handwritten teaser salutation */}
                    <p
                      className="relative line-clamp-1 font-['Caveat'] text-sm opacity-90"
                      style={{
                        color:
                          tpl.design_config.paperStyle === 'paper-midnight'
                            ? '#F2D08A'
                            : tpl.design_config.sealColor,
                      }}
                    >
                      {sample.salutation}
                    </p>

                    <span
                      className="relative mt-0.5 text-base leading-snug font-semibold"
                      style={{ fontFamily: tpl.design_config.fontFamily }}
                    >
                      {tpl.name}
                    </span>

                    {/* Miniature decorative writing lines */}
                    <div className="relative mt-2 flex w-36 flex-col items-center gap-1 opacity-60">
                      <span
                        className="h-[1.5px] w-full rounded-full"
                        style={{ backgroundColor: surface.line }}
                      />
                      <span
                        className="h-[1.5px] w-4/5 rounded-full"
                        style={{ backgroundColor: surface.line }}
                      />
                    </div>

                    <span
                      className="relative mt-2 text-[10px] font-medium tracking-wide uppercase"
                      style={{ color: surface.muted }}
                    >
                      {shortFontLabel(tpl.design_config.fontFamily)}
                    </span>
                  </div>
                </Link>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#7A2840]/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A2840]">
                        {tpl.category}
                      </span>
                      <div className="flex items-center gap-1.5" title="Palet warna tema">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: tpl.design_config.envelopeColor }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: surface.bg }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: tpl.design_config.sealColor }}
                        />
                      </div>
                    </div>

                    <h2 className="mt-2 font-['Fraunces'] text-xl font-semibold text-[#261B1E]">
                      {tpl.name}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A4A4E]">
                      {tpl.description}
                    </p>

                    {tpl.is_premium && (
                      <p className="mt-3 rounded-xl bg-[#FAF5E8] px-3 py-1.5 text-[10px] font-medium text-[#7C5B19]">
                        ✦ Gold Foil &amp; Pita · Perangko Cap Pos · Foto Polaroid · Catatan P.S.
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
