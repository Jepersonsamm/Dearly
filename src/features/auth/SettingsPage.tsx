import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { setAppLanguage } from '@/lib/i18n';
import { useAuthStore } from '@/hooks/useAuthStore';

export function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, setProfile, signOut } = useAuthStore();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [language, setLanguage] = useState<'id' | 'en'>(profile?.preferred_language ?? 'id');
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.updateProfile(profile.id, {
      display_name: displayName,
      preferred_language: language,
    });
    await setAppLanguage(language);
    setProfile({ ...profile, ...updated });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm(t('settings.deleteConfirm'))) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteAccount(profile.id);
      await signOut();
      navigate('/');
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-[#2C1E21]">{t('settings.title')}</h1>

      <form
        onSubmit={handleSave}
        className="mt-6 space-y-5 rounded-3xl border border-[#E5D7C6] bg-white p-6 shadow-xs"
      >
        <h2 className="font-serif text-lg font-semibold text-[#2C1E21]">
          {t('settings.profileSection')}
        </h2>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('auth.email')}
          </label>
          <input
            type="text"
            disabled
            value={profile.email ?? profile.id}
            className="w-full rounded-xl border border-[#EAE0D2] bg-stone-50 px-3.5 py-2.5 text-sm text-[#6E5D60]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('auth.displayName')}
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('settings.language')}
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'id' | 'en')}
            className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
          >
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-full bg-[#8B2E46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
          >
            {t('settings.saveChanges')}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" />
              Saved
            </span>
          )}
        </div>
      </form>

      <div className="mt-8 rounded-3xl border border-rose-200 bg-rose-50/60 p-6">
        <h2 className="font-serif text-lg font-semibold text-rose-900">
          {t('settings.dangerZone')}
        </h2>
        {deleteError && (
          <div className="mt-3 rounded-xl bg-rose-100 p-3 text-xs text-rose-800">
            {deleteError}
          </div>
        )}
        <button
          type="button"
          disabled={deleting}
          onClick={handleDeleteAccount}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" />
          {deleting ? t('editor.saving') : t('settings.deleteAccount')}
        </button>
      </div>
    </div>
  );
}
