import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Lock,
  Mail,
  Music,
  Send,
  Sparkles,
  Stamp,
} from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuthStore';

export function LandingPage() {
  const { t } = useTranslation();
  const { profile } = useAuthStore();

  const features = [
    {
      icon: Stamp,
      title: t('landing.feature1Title'),
      desc: t('landing.feature1Desc'),
    },
    {
      icon: Music,
      title: t('landing.feature2Title'),
      desc: t('landing.feature2Desc'),
    },
    {
      icon: Lock,
      title: t('landing.feature3Title'),
      desc: t('landing.feature3Desc'),
    },
    {
      icon: Send,
      title: t('landing.feature4Title'),
      desc: t('landing.feature4Desc'),
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#E8C5C8]/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#C59B48]/15 blur-3xl" />

        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E5D7C6] bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#8B2E46] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#C59B48]" />
              {t('landing.badge')}
            </div>

            <h1 className="font-serif text-4xl leading-tight font-bold tracking-tight text-[#2C1E21] sm:text-5xl lg:text-[3.25rem]">
              {t('landing.heroTitle')}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5C4B4E] sm:text-lg">
              {t('landing.heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={profile ? '/letters/create' : '/register'}
                className="inline-flex items-center gap-2 rounded-full bg-[#8B2E46] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#8B2E46]/20 transition hover:bg-[#6D2135]"
              >
                {t('landing.ctaStart')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/letter/demo-love-letter"
                className="inline-flex items-center gap-2 rounded-full border border-[#D8C9B8] bg-white px-5 py-3 text-sm font-semibold text-[#2C1E21] transition hover:border-[#8B2E46] hover:text-[#8B2E46]"
              >
                <Mail className="h-4 w-4 text-[#8B2E46]" />
                {t('landing.ctaDemo')}
              </Link>
              <Link
                to="/templates"
                className="px-3 py-2 text-sm font-semibold text-[#6E5D60] underline-offset-4 hover:text-[#8B2E46] hover:underline"
              >
                {t('landing.ctaTemplates')}
              </Link>
            </div>
          </motion.div>

          {/* Editorial Envelope Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-6 shadow-xl shadow-[#8B2E46]/10">
              <div className="relative overflow-hidden rounded-2xl bg-[#8B2E46] p-8 text-center text-[#FAF6F0]">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#E6C78B] bg-[#C59B48] text-[#2C1E21] shadow-md">
                  <Mail className="h-6 w-6 text-white" />
                </div>
                <p className="font-['Caveat'] text-2xl text-[#F5DFDF]">Untuk: Raka Pratama</p>
                <h3 className="mt-1 font-serif text-xl font-semibold">
                  Untuk Sore yang Selalu Kutunggu
                </h3>
                <p className="mt-4 text-xs uppercase tracking-widest text-[#E8C5C8]">
                  A little letter, a lot of feelings.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between text-xs text-[#6E5D60]">
                <span>Rosewood Classic</span>
                <Link
                  to="/letter/demo-love-letter"
                  className="font-semibold text-[#8B2E46] hover:underline"
                >
                  {t('landing.ctaDemo')} →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-[#E7DDD0] bg-white/60 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center font-serif text-3xl font-bold text-[#2C1E21]">
            {t('landing.featuresTitle')}
          </h2>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-[#EAE0D2] bg-[#FAF6F0]/70 p-6 transition hover:border-[#8B2E46]/30 hover:shadow-sm"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B2E46]/10 text-[#8B2E46]">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#2C1E21]">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C4B4E]">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[#E5D7C6] bg-[#F3EBDD]/70 p-8 text-center sm:p-12">
          <h2 className="font-serif text-2xl font-bold text-[#2C1E21] sm:text-3xl">
            {t('landing.howTitle')}
          </h2>
          <div className="mt-8 grid gap-4 text-left sm:grid-cols-3">
            {[t('landing.step1'), t('landing.step2'), t('landing.step3')].map((step) => (
              <div key={step} className="rounded-2xl bg-white/85 p-5 shadow-xs">
                <p className="text-sm font-semibold text-[#2C1E21]">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E7DDD0] px-4 py-8 text-center text-xs text-[#6E5D60]">
        <p className="font-serif text-sm font-semibold text-[#2C1E21]">
          Dearly — Digital Love Letters
        </p>
        <p className="mt-1 italic">A little letter, a lot of feelings.</p>
      </footer>
    </div>
  );
}
