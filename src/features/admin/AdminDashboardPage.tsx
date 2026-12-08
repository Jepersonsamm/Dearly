import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Ban, CheckCircle2, CreditCard, Crown, Music, Palette, Plus, Shield, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { DEFAULT_DESIGN_CONFIG } from '@/lib/demoStore';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatCurrencyIDR, formatDate } from '@/lib/utils';

type AdminTab = 'overview' | 'templates' | 'music' | 'payments';

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('romantic');
  const [newTplPremium, setNewTplPremium] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['adminOverview'],
    queryFn: () => api.adminGetOverview(),
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] }),
      queryClient.invalidateQueries({ queryKey: ['templates'] }),
    ]);
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim()) return;
    setActionError(null);
    try {
      await api.adminCreateTemplate({
        name: newTplName.trim(),
        description: newTplDesc.trim() || 'Template surat Dearly',
        category: newTplCategory,
        thumbnail_path: null,
        design_config: DEFAULT_DESIGN_CONFIG,
        is_premium: newTplPremium,
        is_active: true,
      });
      setNewTplName('');
      setNewTplDesc('');
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleToggleTemplate = async (id: string, nextActive: boolean) => {
    setActionError(null);
    setBusyTemplateId(id);
    try {
      await api.adminToggleTemplate(id, nextActive);
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyTemplateId(null);
    }
  };

  const handleDeleteTemplate = async (id: string, name: string) => {
    if (!window.confirm(`Hapus template "${name}" secara permanen?`)) return;
    setActionError(null);
    setBusyTemplateId(id);
    try {
      await api.adminDeleteTemplate(id);
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyTemplateId(null);
    }
  };

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-[#6E5D60]">
        Loading admin data...
      </div>
    );
  }

  const lang = i18n.language === 'en' ? 'en' : 'id';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B2E46] text-white">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#2C1E21]">{t('admin.title')}</h1>
          <p className="text-xs text-[#6E5D60]">{t('admin.subtitle')}</p>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5D60]">
            <Users className="h-3.5 w-3.5 text-[#8B2E46]" /> {t('admin.users')}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold">{data.profiles.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5D60]">
            <Palette className="h-3.5 w-3.5 text-[#8B2E46]" /> {t('admin.templates')}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold">{data.templates.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5D60]">
            <Music className="h-3.5 w-3.5 text-[#8B2E46]" /> {t('admin.music')}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold">{data.musicTracks.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5D60]">
            <CreditCard className="h-3.5 w-3.5 text-[#8B2E46]" /> {t('admin.payments')}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold">{data.payments.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Users & Letters' },
            { id: 'templates', label: t('admin.templates') },
            { id: 'music', label: t('admin.music') },
            { id: 'payments', label: t('admin.payments') },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              tab === item.id
                ? 'bg-[#8B2E46] text-white'
                : 'border border-[#DFD3C3] bg-white text-[#5C4B4E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5">
            <h2 className="mb-3 font-serif text-lg font-bold">{t('admin.users')}</h2>
            <div className="space-y-2 text-xs">
              {data.profiles.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#EAE0D2] p-3"
                >
                  <div>
                    <p className="font-semibold text-[#2C1E21]">{p.display_name || '-'}</p>
                    <p className="text-[#6E5D60]">{p.email || p.id}</p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold uppercase text-[10px]">
                    {p.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5">
            <h2 className="mb-3 font-serif text-lg font-bold">Moderasi Surat</h2>
            <div className="space-y-2 text-xs">
              {data.letters.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE0D2] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#2C1E21]">{l.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={l.status} />
                      <span className="text-[#6E5D60]">Views: {l.view_count}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.adminDisableLetter(l.id, !l.is_active);
                      refresh();
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1 font-semibold hover:border-[#8B2E46]"
                  >
                    {l.is_active ? (
                      <>
                        <Ban className="h-3 w-3 text-rose-600" /> Disable
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Enable
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <div className="mt-6 space-y-6">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {actionError}
            </div>
          )}

          <form
            onSubmit={handleCreateTemplate}
            className="grid gap-3 rounded-2xl border border-[#E5D7C6] bg-white p-5 sm:grid-cols-4"
          >
            <input
              type="text"
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="Nama template baru"
              className="rounded-xl border border-[#DFD3C3] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newTplDesc}
              onChange={(e) => setNewTplDesc(e.target.value)}
              placeholder="Deskripsi singkat"
              className="rounded-xl border border-[#DFD3C3] px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-3">
              <select
                value={newTplCategory}
                onChange={(e) => setNewTplCategory(e.target.value)}
                className="rounded-xl border border-[#DFD3C3] bg-white px-2.5 py-2 text-xs"
              >
                <option value="romantic">Romantic</option>
                <option value="friendship">Friendship</option>
                <option value="family">Family</option>
                <option value="anniversary">Anniversary</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2C1E21]">
                <input
                  type="checkbox"
                  checked={newTplPremium}
                  onChange={(e) => setNewTplPremium(e.target.checked)}
                />
                Premium (Plus)
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Template
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            {data.templates.map((tpl) => {
              const isBusy = busyTemplateId === tpl.id;
              return (
                <div
                  key={tpl.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D7C6] bg-white p-4 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-base font-bold text-[#2C1E21]">{tpl.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          tpl.is_premium
                            ? 'bg-[#C59B48]/20 text-[#8C6821]'
                            : 'bg-stone-100 text-[#5C4B4E]'
                        }`}
                      >
                        {tpl.is_premium && <Crown className="h-2.5 w-2.5 text-[#C59B48]" />}
                        {tpl.is_premium ? 'Premium' : 'Free'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          tpl.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {tpl.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <p className="mt-0.5 capitalize text-[#6E5D60]">{tpl.category}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleTemplate(tpl.id, !tpl.is_active)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold transition disabled:opacity-50 ${
                        tpl.is_active
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {tpl.is_active ? (
                        <>
                          <Ban className="h-3 w-3" /> Nonaktifkan
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Aktifkan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" /> Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'music' && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {data.musicTracks.map((trk) => (
            <div
              key={trk.id}
              className="flex items-center justify-between rounded-2xl border border-[#E5D7C6] bg-white p-4 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[#2C1E21]">{trk.title}</p>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      trk.is_premium
                        ? 'bg-[#C59B48]/20 text-[#8C6821]'
                        : 'bg-stone-100 text-[#5C4B4E]'
                    }`}
                  >
                    {trk.is_premium && <Crown className="h-2.5 w-2.5 text-[#C59B48]" />}
                    {trk.is_premium ? 'Premium' : 'Free'}
                  </span>
                </div>
                <p className="mt-0.5 text-[#6E5D60]">{trk.artist}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await api.adminToggleMusic(trk.id, !trk.is_active);
                  refresh();
                }}
                className={`rounded-full px-3 py-1 font-semibold ${
                  trk.is_active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {trk.is_active ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <div className="mt-6 rounded-2xl border border-[#E5D7C6] bg-white p-5 text-xs">
          {data.payments.length === 0 ? (
            <p className="text-[#6E5D60]">Belum ada transaksi pembayaran.</p>
          ) : (
            <div className="space-y-2">
              {data.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between rounded-xl border border-[#EAE0D2] p-3"
                >
                  <div>
                    <p className="font-semibold">
                      {formatCurrencyIDR(pay.amount, pay.currency)} · {pay.provider}
                    </p>
                    <p className="text-[#6E5D60]">
                      Ref: {pay.provider_reference || '-'} · {formatDate(pay.created_at, lang)}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                    {pay.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
