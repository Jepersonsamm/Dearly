import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Heart,
  Lock,
  Mail,
  Music,
  Send,
  Sparkles,
  Stamp,
} from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuthStore';

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuthStore();
  const [imgFailed, setImgFailed] = useState(false);
  const isEn = i18n.language === 'en';

  const occasions = isEn
    ? [
        'Love & Anniversary',
        'Birthdays',
        'Graduations & Congrats',
        'Family & Festive',
        'Travel & Year-in-Review Scrapbook',
      ]
    : [
        'Cinta & Anniversary',
        'Ulang Tahun',
        'Wisuda & Ucapan Selamat',
        'Keluarga & Hari Raya',
        'Scrapbook Liburan',
      ];

  const features = [
    {
      icon: Stamp,
      title: t('landing.feature1Title'),
      desc: t('landing.feature1Desc'),
      pillClass: 'bg-[#F5DFE5] text-[#3B051E]',
    },
    {
      icon: Music,
      title: t('landing.feature2Title'),
      desc: t('landing.feature2Desc'),
      pillClass: 'bg-[#E2ECE2] text-[#253427]',
    },
    {
      icon: Lock,
      title: t('landing.feature3Title'),
      desc: t('landing.feature3Desc'),
      pillClass: 'bg-[#F5DFE5] text-[#3B051E]',
    },
    {
      icon: Send,
      title: t('landing.feature4Title'),
      desc: t('landing.feature4Desc'),
      pillClass: 'bg-[#E2ECE2] text-[#253427]',
    },
  ];

  const steps = [t('landing.step1'), t('landing.step2'), t('landing.step3')];

  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col bg-[#FAF7F2] text-[#261B1E]">
      <main className="flex-1">
        {/* Split Hero */}
        <section className="relative overflow-hidden px-6 pt-12 pb-20 lg:pt-20 lg:pb-28">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Editorial Copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-start gap-6 lg:col-span-6"
            >
              <span
                role="status"
                className="inline-flex items-center gap-2 rounded-full bg-[#E2ECE2] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#253427]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t('landing.badge')}
              </span>

              <h1 className="font-['Fraunces'] text-3xl leading-tight font-semibold tracking-tight text-[#261B1E] text-balance sm:text-4xl lg:text-[52px] lg:leading-[60px] lg:tracking-[-0.75px]">
                {t('landing.heroTitle')}
              </h1>

              <p className="max-w-prose text-base leading-relaxed text-[#5A4A4E] text-pretty sm:text-[18px] sm:leading-[28px]">
                {t('landing.heroSubtitle')}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={profile ? '/letters/create' : '/register'}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#6D2E46] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-transform duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2E46] focus-visible:ring-offset-2"
                >
                  <span>{t('landing.ctaStart')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/letter/demo-love-letter"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-6 py-3.5 text-sm font-semibold text-[#261B1E] transition-colors duration-150 hover:bg-[#F5DFE5] hover:text-[#3B051E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2E46] focus-visible:ring-offset-2"
                >
                  <Mail className="h-4 w-4 text-[#6D2E46]" aria-hidden="true" />
                  <span>{t('landing.ctaDemo')}</span>
                </Link>

                <Link
                  to="/templates"
                  className="px-2 py-2 text-sm font-semibold text-[#5A4A4E] underline-offset-4 transition-colors hover:text-[#6D2E46] hover:underline"
                >
                  {t('landing.ctaTemplates')}
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {occasions.map((occ) => (
                  <Link
                    key={occ}
                    to="/templates"
                    className="rounded-full border border-[#DFD4C7]/90 bg-[#FFFDF9]/80 px-3 py-1 text-[11px] font-medium text-[#5A4A4E] transition hover:border-[#6D2E46]/50 hover:text-[#6D2E46]"
                  >
                    {occ}
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Right Column: Tilted Wax-Sealed Envelope & Dried Floral Stationery */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="relative mx-auto w-full max-w-lg pt-4 lg:col-span-6 lg:pt-0"
            >
              {/* Soft floral backdrop image */}
              <div className="stationery-shadow relative -rotate-2 overflow-hidden rounded-2xl bg-[#F5F0E8] p-3">
                {!imgFailed ? (
                  <img
                    src="/images/hero-stationery.jpg"
                    alt="Kertas surat katun, amplop bersegel lilin, dan bunga kering di atas kain linen hangat"
                    onError={() => setImgFailed(true)}
                    className="h-72 w-full rounded-xl object-cover sm:h-80"
                  />
                ) : (
                  <div className="flex h-72 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#F5F0E8] via-[#F2DCE0]/55 to-[#E2ECE2]/60 sm:h-80" />
                )}
              </div>

              {/* Layered Editorial Envelope Preview Card */}
              <article className="stationery-shadow relative mx-auto -mt-36 w-11/12 rotate-1 rounded-2xl border border-[#DFD4C7]/60 bg-[#FFFDF9] p-5 transition-transform duration-300 hover:rotate-0 sm:w-10/12">
                <div className="flex flex-col items-center gap-3 rounded-xl bg-[#6D2E46] px-6 py-8 text-center text-white">
                  {/* Wax seal medallion */}
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C59B48] text-white shadow-md ring-4 ring-[#F2DCE0]/30">
                    <Heart className="h-6 w-6 fill-current" aria-hidden="true" />
                  </div>

                  <p className="font-['Caveat'] text-[28px] leading-[34px] font-semibold text-[#F2DCE0]">
                    Untuk: Madeline
                  </p>

                  <h2 className="font-['Fraunces'] text-2xl leading-8 font-semibold tracking-tight text-white text-balance">
                    Untuk Sore yang Selalu Kutunggu
                  </h2>

                  <p className="pt-1 text-xs font-medium uppercase tracking-widest text-[#F2DCE0]">
                    A little letter, a lot of feelings.
                  </p>
                </div>

                <footer className="mt-4 flex items-center justify-between px-1">
                  <span className="text-xs font-medium tracking-wide text-[#5A4A4E]">
                    Rosewood Classic
                  </span>
                  <Link
                    to="/letter/demo-love-letter"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#6D2E46] hover:underline"
                  >
                    <span>{t('landing.ctaDemo')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </footer>
              </article>
            </motion.div>
          </div>
        </section>

        {/* Features: 4-Pillar Editorial Index */}
        <section id="fitur" className="bg-[#F5F0E8] px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
              <h2 className="font-['Fraunces'] text-[28px] leading-[36px] font-semibold tracking-tight text-[#261B1E] text-balance lg:text-[36px] lg:leading-[44px] lg:tracking-[-0.5px]">
                {t('landing.featuresTitle')}
              </h2>
              <p className="text-[15px] leading-6 text-[#5A4A4E] text-pretty">
                {t('landing.featuresSubtitle')}
              </p>
            </div>

            <div className="mt-14 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <article
                  key={f.title}
                  className="flex h-full flex-col gap-4 rounded-2xl bg-[#FFFDF9] p-7 transition-transform duration-150 hover:-translate-y-1"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-full ${f.pillClass}`}
                  >
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-['Fraunces'] text-xl leading-7 font-semibold text-[#261B1E]">
                    {f.title}
                  </h3>
                  <p className="text-[15px] leading-6 text-[#5A4A4E] text-pretty">{f.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works: Compact Step Ribbon */}
        <section id="cara-kerja" className="px-6 py-20">
          <div className="mx-auto max-w-5xl rounded-2xl bg-[#EFE8DC] p-8 sm:p-12">
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="font-['Fraunces'] text-[28px] leading-[36px] font-semibold tracking-tight text-[#261B1E] text-balance lg:text-[36px] lg:leading-[44px] lg:tracking-[-0.5px]">
                {t('landing.howTitle')}
              </h2>
              <p className="text-[15px] leading-6 text-[#5A4A4E]">
                {t('landing.howSubtitle')}
              </p>
            </div>

            <div className="mt-10 grid items-stretch gap-5 sm:grid-cols-3">
              {steps.map((step, index) => (
                <div
                  key={step}
                  className="flex h-full flex-col gap-3 rounded-xl bg-[#FFFDF9] p-6"
                >
                  <span
                    role="status"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5DFE5] text-xs font-semibold text-[#3B051E]"
                  >
                    {index + 1}
                  </span>
                  <p className="text-[15px] leading-6 text-[#261B1E] text-balance">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[#DFD4C7]/60 bg-[#FAF7F2] px-6 py-10 text-center">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-1.5">
          <p className="font-['Fraunces'] text-xl font-semibold text-[#261B1E]">
            Dearly — Heartfelt Digital Letters &amp; Keepsakes
          </p>
          <p className="font-['Fraunces'] text-[15px] italic text-[#5A4A4E]">
            A little letter, a lot of feelings.
          </p>
          <p className="mt-3 text-xs text-[#6E5D60]">
            &copy; {new Date().getFullYear()} Dearly · senddearly.my.id.{' '}
            {isEn ? 'All rights reserved.' : 'Hak cipta dilindungi.'}
          </p>
        </div>
      </footer>
    </div>
  );
}
