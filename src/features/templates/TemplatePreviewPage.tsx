import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Crown, Heart, Lock, PenLine } from 'lucide-react';
import { api } from '@/lib/api';
import { decodeUrlParam, encodeUrlParam } from '@/lib/urlParam';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import {
  CornerOrnaments,
  LuxuryWatermark,
  PaperGrainOverlay,
  PostageStamp,
} from '@/components/shared/StationeryDecor';

const ENVELOPE_COLOR_LABELS: Record<string, string> = {
  '#F2DCE0': 'Mawar Pucat',
  '#241B1E': 'Beludru Gelap',
  '#E5EBE7': 'Hijau Sage',
  '#EAE0D2': 'Sutra Sampanye',
  '#7B2840': 'Marun Pekat',
  '#EFE6D9': 'Linen Hangat',
};

const SEAL_COLOR_LABELS: Record<string, string> = {
  '#8B2E46': 'Burgundy Klasik',
  '#C59B48': 'Emas Antik',
  '#4E6557': 'Botani Sage',
  '#561B33': 'Anggur Gelap',
  '#D6A5AC': 'Mawar Pastel',
};

export function TemplatePreviewPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = decodeUrlParam(rawId);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { profile, subscription } = useAuthStore();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.listTemplates(false),
  });

  const template = templates.find((tpl) => tpl.id === id);
  const isPlus = isPlusSubscription(subscription);
  const isEn = i18n.language === 'en';

  const handleUseTemplate = () => {
    if (!template) return;
    if (!profile) {
      navigate('/register');
      return;
    }
    if (template.is_premium && !isPlus) {
      navigate('/pricing');
      return;
    }
    navigate(`/letters/create?templateId=${encodeUrlParam(template.id)}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF7F2] text-sm text-[#5A4A4E]">
        Loading...
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FAF7F2] px-4 text-center">
        <p className="font-['Fraunces'] text-2xl font-semibold text-[#261B1E]">
          {t('templates.notFound')}
        </p>
        <Link
          to="/templates"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#7A2840] px-5 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('templates.backToGallery')}
        </Link>
      </div>
    );
  }

  const isVintage =
    template.design_config.paperStyle === 'paper-vintage' ||
    template.design_config.paperStyle === 'paper-midnight';
  const paperBg = isVintage ? '#F6ECD9' : '#FFFDF9';

  const shortFont = (font: string) => {
    if (font === 'Cormorant Garamond') return 'Cormorant';
    if (font === 'Plus Jakarta Sans') return 'Jakarta Sans';
    return font;
  };

  const envHex = template.design_config.envelopeColor.toUpperCase();
  const sealHex = template.design_config.sealColor.toUpperCase();
  const envelopeLabel = ENVELOPE_COLOR_LABELS[envHex] ?? envHex;
  const sealLabel = SEAL_COLOR_LABELS[sealHex] ?? sealHex;

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#FAF7F2]">
      {/* Sub-header Bar */}
      <div className="border-b border-[#EAE0D2] bg-[#FFFDF9]/90 px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/templates"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#261B1E] transition hover:border-[#7A2840] hover:text-[#7A2840]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('templates.galleryShort')}
            </Link>

            <span className="font-['Fraunces'] text-base font-medium text-[#261B1E]">
              {template.name}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                template.is_premium
                  ? 'bg-[#B59247] text-white'
                  : 'border border-[#DFD4C7] bg-[#FFFDF9] text-[#5A4A4E]'
              }`}
            >
              {template.is_premium && <Lock className="h-2.5 w-2.5" />}
              {template.is_premium ? t('templates.premium') : t('templates.free')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleUseTemplate}
            className="inline-flex items-center gap-2 rounded-full bg-[#7A2840] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#621E32]"
          >
            <PenLine className="h-3.5 w-3.5" />
            {template.is_premium && !isPlus
              ? 'Dearly Plus'
              : t('templates.writeWithTemplate')}
          </button>
        </div>
      </div>

      {/* Main Letter Preview Canvas */}
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div
          className="relative overflow-hidden rounded-3xl border border-black/5 p-5 shadow-sm sm:p-10 md:p-14"
          style={{
            backgroundColor: template.design_config.envelopeColor,
            backgroundImage: template.is_premium
              ? template.design_config.ornament === 'stars'
                ? 'radial-gradient(rgba(197,155,72,0.24) 1.2px, transparent 1.2px)'
                : 'repeating-linear-gradient(135deg, rgba(197,155,72,0.09) 0px, rgba(197,155,72,0.09) 2px, transparent 2px, transparent 16px)'
              : undefined,
            backgroundSize: template.is_premium && template.design_config.ornament === 'stars' ? '24px 24px' : undefined,
          }}
        >
          <article
            className={`relative mx-auto max-w-2xl overflow-hidden rounded-xl p-4 shadow-xl sm:p-6 ${
              template.is_premium ? 'ring-1 ring-[#C59B48]/50' : ''
            }`}
            style={{ backgroundColor: paperBg, color: '#261B1E' }}
          >
            {template.is_premium && (
              <>
                <PaperGrainOverlay />
                <LuxuryWatermark
                  ornament={template.design_config.ornament}
                  color={template.design_config.sealColor}
                />
              </>
            )}
            {/* Inner Stationery Border Frame */}
            <div
              className={`relative rounded-lg px-7 py-9 sm:px-12 sm:py-11 ${
                template.is_premium
                  ? 'border-2 border-[#C59B48]/45'
                  : 'border border-[#EAE0D2]'
              }`}
            >
              {template.is_premium && (
                <CornerOrnaments
                  ornament={template.design_config.ornament}
                  color="#C59B48"
                />
              )}

              {/* Top Meta, Postage Stamp (Plus) & Wax Seal */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A2840]">
                    {template.category} · {template.name}
                  </p>
                  <p className="mt-1 text-xs text-[#6E5D60]">
                    {isEn ? 'Jakarta, December 7, 2026' : 'Jakarta, 7 Desember 2026'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {template.is_premium && (
                    <PostageStamp
                      ornament={template.design_config.ornament}
                      sealColor="#C59B48"
                    />
                  )}
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md ${
                      template.is_premium ? 'ring-2 ring-[#C59B48]/70 ring-offset-2' : ''
                    }`}
                    style={{ backgroundColor: template.design_config.sealColor }}
                  >
                    <Heart className="h-4.5 w-4.5 fill-current text-white" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <div className="my-6 h-px w-full bg-[#EAE0D2]" />

              {/* Sample Salutation */}
              <h2
                className="text-2xl leading-snug font-medium italic sm:text-[28px]"
                style={{ fontFamily: template.design_config.fontFamily }}
              >
                {isEn
                  ? 'For Madeline, through every twilight we share,'
                  : 'Untuk Madeline, di setiap senja yang kita lalui,'}
              </h2>

              {/* Sample Body */}
              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#3A2C30] sm:text-[15px]">
                {isEn ? (
                  <>
                    <p>
                      There are days when words feel too brief to hold how calm my heart becomes
                      whenever I hear your voice. Amid the bustle of the city and passing hours,
                      your name remains my warmest place to return.
                    </p>
                    <p>
                      Thank you for showing me that love does not only live in grand celebrations—it
                      lives in morning coffee, holding hands during sudden rain, and quiet laughter
                      only the two of us understand.
                    </p>
                    <p>
                      May this little letter be a gentle reminder that wherever your steps take you
                      today, I am always here waiting for you with all my heart.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      Ada hari-hari ketika kata terasa terlalu singkat untuk menampung betapa
                      tenangnya hatiku setiap kali mendengar suaramu. Di tengah riuhnya kota dan
                      waktu yang terus berlari, namamu selalu menjadi tempat pulang yang paling
                      hangat.
                    </p>
                    <p>
                      Terima kasih telah mengajariku bahwa cinta tidak selalu hadir dalam perayaan
                      besar—ia hidup dalam kopi hangat di pagi hari, genggaman tangan saat hujan
                      turun tiba-tiba, dan tawa kecil yang hanya kita berdua mengerti.
                    </p>
                    <p>
                      Semoga surat kecil ini menjadi pengingat sederhana bahwa di mana pun
                      langkahmu pergi hari ini, selalu ada aku yang menunggumu dengan sepenuh hati.
                    </p>
                  </>
                )}
              </div>

              <div className="my-7 h-px w-full bg-[#EAE0D2]" />

              {/* Sign-off & P.S. (P.S. exclusive to Premium/Plus) */}
              <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-end">
                {template.is_premium ? (
                  <p className="font-['Caveat'] text-base text-[#6E5D60] sm:max-w-xs">
                    {isEn
                      ? 'P.S. Don’t forget to play the music while reading this.'
                      : 'P.S. Jangan lupa putar melodi pengiringnya sambil membaca surat ini.'}
                  </p>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#8C7B7E]">
                    <Crown className="h-3 w-3 text-[#C59B48]" />
                    {isEn
                      ? 'Gold foil, stamp & P.S. unlocked in Dearly Plus'
                      : 'Bingkai foil, perangko & P.S. tersedia di Dearly Plus'}
                  </span>
                )}

                <div className="w-full text-right sm:w-auto">
                  <p className="text-xs text-[#6E5D60]">
                    {template.design_config.signature || t('templates.sampleSignOff')}
                  </p>
                  <p
                    className="mt-1 text-xl italic text-[#7A2840]"
                    style={{ fontFamily: template.design_config.fontFamily }}
                  >
                    Ardian
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>

        {/* Bottom 3 Metadata Spec Cards */}
        <div className="mx-auto mt-7 grid max-w-2xl gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#EAE0D2] bg-[#FFFDF9] px-5 py-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A2840]">
              {t('templates.specEnvelope')}
            </p>
            <p className="mt-1 font-['Fraunces'] text-sm font-semibold text-[#261B1E]">
              {envelopeLabel}
            </p>
          </div>

          <div className="rounded-xl border border-[#EAE0D2] bg-[#FFFDF9] px-5 py-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A2840]">
              {t('templates.specSeal')}
            </p>
            <p className="mt-1 font-['Fraunces'] text-sm font-semibold text-[#261B1E]">
              {sealLabel}
            </p>
          </div>

          <div className="rounded-xl border border-[#EAE0D2] bg-[#FFFDF9] px-5 py-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A2840]">
              {t('templates.specTypography')}
            </p>
            <p className="mt-1 font-['Fraunces'] text-sm font-semibold text-[#261B1E]">
              {shortFont(template.design_config.fontFamily)} &amp; Proza
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
