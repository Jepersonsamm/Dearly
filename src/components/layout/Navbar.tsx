import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Gift, Globe, LogOut, Mail, Menu, PenLine, Shield, User, X } from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
import { setAppLanguage } from '@/lib/i18n';
import { api } from '@/lib/api';

export function Navbar() {
  const { t, i18n } = useTranslation();
  const { profile, signOut } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleLanguage = async () => {
    const next = i18n.language === 'id' ? 'en' : 'id';
    await setAppLanguage(next);
    if (profile) {
      await api.updateProfile(profile.id, { preferred_language: next }).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    showToast(
      t('auth.logoutSuccessToast', {
        defaultValue: 'Anda berhasil keluar dari akun.',
      }),
      'info'
    );
    navigate('/');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-[#6D2E46]' : 'text-[#5A4A4E] hover:text-[#6D2E46]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFD4C7]/60 bg-[#FAF7F2]/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6D2E46] text-white shadow-sm transition-transform group-hover:scale-105">
              <Mail className="h-4.5 w-4.5" />
            </span>
            <div>
              <span className="font-['Fraunces'] text-xl font-semibold tracking-tight text-[#261B1E]">
                Dearly
              </span>
              {api.isDemoMode && (
                <span className="ml-2 rounded-full bg-[#C59B48]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8C6821]">
                  Demo
                </span>
              )}
            </div>
          </Link>
        </div>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLink to="/" end className={linkClass}>
            {t('nav.home')}
          </NavLink>
          {profile && (
            <NavLink to="/letters" className={linkClass}>
              {t('nav.letters')}
            </NavLink>
          )}
          <NavLink to="/templates" className={linkClass}>
            {t('nav.templates')}
          </NavLink>
          <NavLink to="/pricing" className={linkClass}>
            {t('nav.pricing')}
          </NavLink>
          {profile && (
            <>
              <NavLink to="/dashboard" className={linkClass}>
                {t('nav.dashboard')}
              </NavLink>
              <NavLink to="/referrals" className={linkClass}>
                <span className="inline-flex items-center gap-1">
                  <Gift className="h-3.5 w-3.5" />
                  {t('nav.referral', { defaultValue: 'Referral' })}
                </span>
              </NavLink>
              {profile.role === 'admin' && (
                <NavLink to="/admin" className={linkClass}>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5" />
                    {t('nav.admin')}
                  </span>
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD3C3] bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#5C4B4E] transition hover:border-[#8B2E46]/40 hover:text-[#8B2E46]"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5" />
            {i18n.language.toUpperCase()}
          </button>

          {profile ? (
            <>
              <Link
                to="/letters/create"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#6D2E46] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:opacity-95"
              >
                <PenLine className="h-4 w-4" />
                {t('nav.createLetter')}
              </Link>
              <Link
                to="/settings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD3C3] bg-white text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                title={t('nav.settings')}
              >
                <User className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD3C3] bg-white text-[#5C4B4E] hover:border-red-400 hover:text-red-600"
                title={t('nav.logout')}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-[#5C4B4E] hover:text-[#8B2E46]"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#6D2E46] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:opacity-95"
              >
                {t('nav.register')}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-[#5C4B4E] md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E7DDD0] bg-[#FAF6F0] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
              {t('nav.home')}
            </Link>
            {profile && (
              <Link to="/letters" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
                {t('nav.letters')}
              </Link>
            )}
            <Link to="/templates" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
              {t('nav.templates')}
            </Link>
            <Link to="/pricing" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
              {t('nav.pricing')}
            </Link>
            {profile ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
                  {t('nav.dashboard')}
                </Link>
                <Link to="/referrals" onClick={() => setMobileOpen(false)} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2C1E21]">
                  <Gift className="h-4 w-4 text-[#8B2E46]" />
                  {t('nav.referral', { defaultValue: 'Referral' })}
                </Link>
                <Link to="/letters/create" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-[#8B2E46]">
                  {t('nav.createLetter')}
                </Link>
                <Link to="/settings" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
                  {t('nav.settings')}
                </Link>
                {profile.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#8B2E46]">
                    {t('nav.admin')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-left text-sm font-medium text-red-600"
                >
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#2C1E21]">
                  {t('nav.login')}
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-[#8B2E46]">
                  {t('nav.register')}
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={toggleLanguage}
              className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DFD3C3] px-3 py-1 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5" />
              {i18n.language === 'id' ? 'Bahasa Indonesia' : 'English'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
