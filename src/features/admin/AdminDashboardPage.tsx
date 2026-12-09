import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Ban,
  CheckCircle2,
  CreditCard,
  Crown,
  Eye,
  Megaphone,
  Music,
  Palette,
  Pencil,
  Play,
  Plus,
  Search,
  Shield,
  Square,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { api, DEFAULT_PLUS_MAINTENANCE } from '@/lib/api';
import { AmbientSynthPlayer } from '@/lib/audioSynth';
import { DEFAULT_DESIGN_CONFIG } from '@/lib/demoStore';
import { useToastStore } from '@/hooks/useToastStore';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AdminLetterViewerModal } from '@/components/shared/AdminLetterViewerModal';
import { LetterActivityModal } from '@/components/shared/LetterActivityModal';
import { formatCurrencyIDR, formatDate } from '@/lib/utils';
import {
  Letter,
  LetterStatus,
  LetterTemplate,
  MusicTrack,
  PlusMaintenanceConfig,
  Profile,
} from '@/types';

const BUILTIN_MUSIC_PRESETS = [
  { value: 'builtin/piano-rain', label: 'Synth: Piano Hujan Lembut' },
  { value: 'builtin/golden-waltz', label: 'Synth: Waltz Emas Klasik' },
  { value: 'builtin/paper-boat', label: 'Synth: Melodi Perahu Kertas' },
  { value: 'builtin/midnight-lullaby', label: 'Synth: Nokturne Tengah Malam' },
];

type AdminTab = 'overview' | 'templates' | 'music' | 'payments' | 'announcement';

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [letterSearch, setLetterSearch] = useState('');
  const [letterStatusFilter, setLetterStatusFilter] = useState<LetterStatus | 'all'>('all');
  const [viewingLetterId, setViewingLetterId] = useState<string | null>(null);
  const [activityLetter, setActivityLetter] = useState<Letter | null>(null);
  const [maintForm, setMaintForm] = useState<PlusMaintenanceConfig>(DEFAULT_PLUS_MAINTENANCE);
  const [savingMaint, setSavingMaint] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<LetterTemplate | null>(null);
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('Surat Cinta');
  const [newTplPremium, setNewTplPremium] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null);

  // Music CRUD state
  const [editingMusic, setEditingMusic] = useState<MusicTrack | null>(null);
  const [musicTitle, setMusicTitle] = useState('');
  const [musicArtist, setMusicArtist] = useState('Dearly Studio');
  const [musicSourceType, setMusicSourceType] = useState<'upload' | 'builtin'>('upload');
  const [musicBuiltinPath, setMusicBuiltinPath] = useState('builtin/piano-rain');
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [musicDuration, setMusicDuration] = useState('120');
  const [musicPremium, setMusicPremium] = useState(false);
  const [savingMusic, setSavingMusic] = useState(false);
  const [busyMusicId, setBusyMusicId] = useState<string | null>(null);
  const [playingMusicId, setPlayingMusicId] = useState<string | null>(null);
  const synthRef = useRef<AmbientSynthPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      synthRef.current?.stop();
      audioRef.current?.pause();
    };
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['adminOverview'],
    queryFn: () => api.adminGetOverview(),
  });

  const { data: savedMaint } = useQuery({
    queryKey: ['platformSettings', 'plus_maintenance'],
    queryFn: () => api.getPlusMaintenance(),
  });

  useEffect(() => {
    if (savedMaint) {
      setMaintForm(savedMaint);
    }
  }, [savedMaint]);

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setSavingMaint(true);
    try {
      const updated = await api.adminUpdatePlusMaintenance(maintForm);
      setMaintForm(updated);
      await queryClient.invalidateQueries({ queryKey: ['platformSettings', 'plus_maintenance'] });
      showToast(
        updated.enabled
          ? 'Pengumuman Maintenance Dearly Plus diaktifkan!'
          : 'Pengumuman Maintenance Dearly Plus dinonaktifkan.',
        'success'
      );
    } catch (err) {
      setActionError((err as Error).message);
      showToast((err as Error).message, 'error');
    } finally {
      setSavingMaint(false);
    }
  };

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] }),
      queryClient.invalidateQueries({ queryKey: ['templates'] }),
      queryClient.invalidateQueries({ queryKey: ['musicTracks'] }),
    ]);
  };

  const resetTemplateForm = () => {
    setEditingTemplate(null);
    setNewTplName('');
    setNewTplDesc('');
    setNewTplCategory('Surat Cinta');
    setNewTplPremium(false);
  };

  const startEditTemplate = (tpl: LetterTemplate) => {
    setActionError(null);
    setEditingTemplate(tpl);
    setNewTplName(tpl.name);
    setNewTplDesc(tpl.description || '');
    setNewTplCategory(tpl.category || 'romantic');
    setNewTplPremium(Boolean(tpl.is_premium));
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim()) return;
    setActionError(null);
    setSavingTemplate(true);
    try {
      if (editingTemplate) {
        await api.adminUpdateTemplate(editingTemplate.id, {
          name: newTplName.trim(),
          description: newTplDesc.trim() || 'Template surat Dearly',
          category: newTplCategory,
          is_premium: newTplPremium,
        });
      } else {
        await api.adminCreateTemplate({
          name: newTplName.trim(),
          description: newTplDesc.trim() || 'Template surat Dearly',
          category: newTplCategory,
          thumbnail_path: null,
          design_config: DEFAULT_DESIGN_CONFIG,
          is_premium: newTplPremium,
          is_active: true,
        });
      }
      resetTemplateForm();
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSavingTemplate(false);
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

  const resetMusicForm = () => {
    setEditingMusic(null);
    setMusicTitle('');
    setMusicArtist('Dearly Studio');
    setMusicSourceType('upload');
    setMusicBuiltinPath('builtin/piano-rain');
    setMusicFile(null);
    setMusicDuration('120');
    setMusicPremium(false);
  };

  const startEditMusic = (trk: MusicTrack) => {
    setActionError(null);
    setEditingMusic(trk);
    setMusicTitle(trk.title);
    setMusicArtist(trk.artist);
    setMusicDuration(String(trk.duration_seconds || 120));
    setMusicPremium(trk.is_premium);
    setMusicFile(null);
    if (trk.storage_path.startsWith('builtin/')) {
      setMusicSourceType('builtin');
      setMusicBuiltinPath(trk.storage_path);
    } else {
      setMusicSourceType('upload');
    }
  };

  const handleSelectMusicFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMusicFile(file);
    if (!musicTitle.trim()) {
      setMusicTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    const objectUrl = URL.createObjectURL(file);
    const probe = new Audio(objectUrl);
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setMusicDuration(String(Math.round(probe.duration)));
      }
      URL.revokeObjectURL(objectUrl);
    };
    probe.onerror = () => URL.revokeObjectURL(objectUrl);
  };

  const handleSaveMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!musicTitle.trim()) {
      setActionError('Judul lagu wajib diisi.');
      return;
    }
    if (!editingMusic && musicSourceType === 'upload' && !musicFile) {
      setActionError('Pilih file audio (MP3, OGG, atau WAV) atau gunakan preset Synth bawaan.');
      return;
    }

    setActionError(null);
    setSavingMusic(true);
    let uploadedNewPath: string | null = null;
    try {
      let nextStoragePath =
        musicSourceType === 'builtin'
          ? musicBuiltinPath
          : editingMusic?.storage_path || '';

      if (musicSourceType === 'upload' && musicFile) {
        uploadedNewPath = await api.adminUploadMusicFile(musicFile);
        nextStoragePath = uploadedNewPath;
      }

      if (!nextStoragePath) {
        throw new Error('Sumber audio tidak valid.');
      }

      const parsedDuration = Math.max(0, Math.round(Number(musicDuration) || 0));

      if (editingMusic) {
        const previousPath = editingMusic.storage_path;
        await api.adminUpdateMusic(editingMusic.id, {
          title: musicTitle.trim(),
          artist: musicArtist.trim() || 'Dearly Studio',
          storage_path: nextStoragePath,
          duration_seconds: parsedDuration,
          is_premium: musicPremium,
        });
        if (previousPath && previousPath !== nextStoragePath) {
          await api.adminRemoveMusicFile(previousPath);
        }
      } else {
        await api.adminCreateMusic({
          title: musicTitle.trim(),
          artist: musicArtist.trim() || 'Dearly Studio',
          storage_path: nextStoragePath,
          duration_seconds: parsedDuration,
          is_premium: musicPremium,
          is_active: true,
        });
      }

      resetMusicForm();
      await refresh();
    } catch (err) {
      if (uploadedNewPath) {
        await api.adminRemoveMusicFile(uploadedNewPath);
      }
      setActionError((err as Error).message);
    } finally {
      setSavingMusic(false);
    }
  };

  const stopMusicPreview = () => {
    synthRef.current?.stop();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingMusicId(null);
  };

  const toggleMusicPreview = async (trk: MusicTrack) => {
    if (playingMusicId === trk.id) {
      stopMusicPreview();
      return;
    }
    stopMusicPreview();
    if (trk.storage_path.startsWith('builtin/')) {
      if (!synthRef.current) synthRef.current = new AmbientSynthPlayer();
      synthRef.current.start(trk.storage_path, 0.45);
      setPlayingMusicId(trk.id);
      return;
    }
    try {
      const url = await api.getMusicPreviewUrl(trk.storage_path);
      if (!url) return;
      const audio = new Audio(url);
      audio.volume = 0.45;
      audio.onended = () => setPlayingMusicId(null);
      audioRef.current = audio;
      await audio.play();
      setPlayingMusicId(trk.id);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleToggleMusic = async (trk: MusicTrack) => {
    setActionError(null);
    setBusyMusicId(trk.id);
    try {
      await api.adminToggleMusic(trk.id, !trk.is_active);
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyMusicId(null);
    }
  };

  const handleDeleteMusic = async (trk: MusicTrack) => {
    if (!window.confirm(`Hapus musik "${trk.title}" secara permanen?`)) return;
    if (playingMusicId === trk.id) stopMusicPreview();
    setActionError(null);
    setBusyMusicId(trk.id);
    try {
      await api.adminDeleteMusic(trk.id, trk.storage_path);
      if (editingMusic?.id === trk.id) resetMusicForm();
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyMusicId(null);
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
            {
              id: 'announcement',
              label: savedMaint?.enabled ? 'Pengumuman (Aktif)' : 'Pengumuman & Maintenance',
            },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id !== 'music') stopMusicPreview();
              setTab(item.id);
            }}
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

      {tab === 'overview' && (() => {
        const profileMap = new Map<string, Profile>(
          data.profiles.map((p) => [p.id, p])
        );
        const letterCountByUser = new Map<string, number>();
        for (const l of data.letters) {
          letterCountByUser.set(l.user_id, (letterCountByUser.get(l.user_id) ?? 0) + 1);
        }
        const activePlusUserIds = new Set(
          data.subscriptions
            .filter(
              (s) =>
                s.status === 'active' &&
                (!s.ends_at || new Date(s.ends_at).getTime() > Date.now())
            )
            .map((s) => s.user_id)
        );

        const uq = userSearch.trim().toLowerCase();
        const filteredProfiles = data.profiles.filter(
          (p) =>
            !uq ||
            (p.display_name || '').toLowerCase().includes(uq) ||
            (p.email || '').toLowerCase().includes(uq) ||
            p.id.toLowerCase().includes(uq)
        );

        const lq = letterSearch.trim().toLowerCase();
        const filteredLetters = data.letters.filter((l) => {
          if (selectedUserId && l.user_id !== selectedUserId) return false;
          if (letterStatusFilter !== 'all' && l.status !== letterStatusFilter) return false;
          if (!lq) return true;
          const creator = profileMap.get(l.user_id);
          return (
            l.title.toLowerCase().includes(lq) ||
            (l.recipient_name || '').toLowerCase().includes(lq) ||
            (creator?.display_name || '').toLowerCase().includes(lq) ||
            (creator?.email || '').toLowerCase().includes(lq)
          );
        });

        const selectedUser = selectedUserId ? profileMap.get(selectedUserId) : null;

        return (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left Column: Users */}
            <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-lg font-bold">{t('admin.users')}</h2>
                <span className="text-[11px] text-[#6E5D60]">
                  Klik user untuk filter suratnya
                </span>
              </div>

              <div className="relative mt-3">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7A7D]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Cari nama atau ID pengguna..."
                  className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/50 py-1.5 pl-8 pr-3 text-xs focus:border-[#8B2E46] focus:outline-none"
                />
              </div>

              <div className="mt-3 max-h-[540px] space-y-2 overflow-y-auto pr-1 text-xs">
                {filteredProfiles.map((p) => {
                  const count = letterCountByUser.get(p.id) ?? 0;
                  const isSelected = selectedUserId === p.id;
                  const hasPlus = activePlusUserIds.has(p.id);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedUserId((prev) => (prev === p.id ? null : p.id))
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-[#8B2E46] bg-[#8B2E46]/5 ring-1 ring-[#8B2E46]/30'
                          : 'border-[#EAE0D2] hover:border-[#8B2E46]/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate font-semibold text-[#2C1E21]">
                            {p.display_name || 'Tanpa Nama'}
                          </p>
                          {hasPlus && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C59B48]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8C6821]">
                              <Crown className="h-2.5 w-2.5 text-[#C59B48]" /> Plus
                            </span>
                          )}
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5C4B4E]">
                            {p.role}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#6E5D60]">
                          {p.email || p.id}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          count > 0
                            ? 'bg-[#8B2E46]/10 text-[#8B2E46]'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {count} surat
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: User Letters & Full Inspector */}
            <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-bold">
                    {selectedUser
                      ? `Surat Milik ${selectedUser.display_name || 'User'}`
                      : 'Semua Surat Pengguna'}
                  </h2>
                  <p className="text-[11px] text-[#6E5D60]">
                    Menampilkan {filteredLetters.length} dari {data.letters.length} surat
                  </p>
                </div>

                {selectedUserId && (
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#8B2E46]/10 px-3 py-1 text-xs font-semibold text-[#8B2E46] hover:bg-[#8B2E46]/20"
                  >
                    <X className="h-3 w-3" /> Tampilkan Semua User
                  </button>
                )}
              </div>

              {/* Search & Status Filter */}
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7A7D]" />
                  <input
                    type="text"
                    value={letterSearch}
                    onChange={(e) => setLetterSearch(e.target.value)}
                    placeholder="Cari judul surat, penerima, atau pembuat..."
                    className="w-full rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/50 py-1.5 pl-8 pr-3 text-xs focus:border-[#8B2E46] focus:outline-none"
                  />
                </div>
                <select
                  value={letterStatusFilter}
                  onChange={(e) =>
                    setLetterStatusFilter(e.target.value as LetterStatus | 'all')
                  }
                  className="rounded-xl border border-[#DFD3C3] bg-white px-3 py-1.5 text-xs font-medium text-[#2C1E21] focus:border-[#8B2E46] focus:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="disabled">Disabled</option>
                  <option value="archived">Archived</option>
                  <option value="expired">Expired</option>
                </select>
              </div>

              <div className="mt-3 max-h-[540px] space-y-2.5 overflow-y-auto pr-1 text-xs">
                {filteredLetters.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D8C9B8] bg-[#FAF6F0]/50 py-10 text-center text-[#6E5D60]">
                    Tidak ada surat yang cocok dengan filter saat ini.
                  </div>
                ) : (
                  filteredLetters.map((l) => {
                    const creator = profileMap.get(l.user_id);
                    return (
                      <div
                        key={l.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#EAE0D2] p-3.5 transition hover:border-[#8B2E46]/40 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingLetterId(l.id)}
                              className="truncate text-left font-serif text-sm font-bold text-[#2C1E21] hover:text-[#8B2E46]"
                            >
                              {l.title}
                            </button>
                            <StatusBadge status={l.status} />
                          </div>
                          <p className="mt-1 text-[11px] text-[#6E5D60]">
                            Oleh:{' '}
                            <button
                              type="button"
                              onClick={() => setSelectedUserId(l.user_id)}
                              className="font-semibold text-[#8B2E46] hover:underline"
                            >
                              {creator?.display_name || l.user_id.slice(0, 8)}
                            </button>{' '}
                            · Untuk:{' '}
                            <span className="font-medium text-[#2C1E21]">
                              {l.recipient_name || '-'}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#8C7A7D]">
                            {formatDate(l.created_at, lang)} · Views: {l.view_count}
                            {l.max_views ? `/${l.max_views}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingLetterId(l.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#8B2E46] px-3 py-1.5 font-semibold text-white hover:bg-[#6D2135]"
                          >
                            <Eye className="h-3 w-3" /> Lihat Surat
                          </button>

                          <button
                            type="button"
                            onClick={() => setActivityLetter(l)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-2.5 py-1.5 font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                            title="Riwayat & Balasan"
                          >
                            <Activity className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await api.adminDisableLetter(l.id, !l.is_active);
                              refresh();
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1.5 font-semibold hover:border-[#8B2E46]"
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
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {tab === 'templates' && (
        <div className="mt-6 space-y-6">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {actionError}
            </div>
          )}

          <form
            onSubmit={handleSaveTemplate}
            className="space-y-3 rounded-2xl border border-[#E5D7C6] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#2C1E21]">
                {editingTemplate ? `Edit Template: ${editingTemplate.name}` : 'Tambah Template Baru'}
              </p>
              {editingTemplate && (
                <button
                  type="button"
                  onClick={resetTemplateForm}
                  className="text-xs font-semibold text-[#6E5D60] hover:text-[#8B2E46]"
                >
                  Batal Edit
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                value={newTplName}
                onChange={(e) => setNewTplName(e.target.value)}
                placeholder="Nama template"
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
                  <option value="Surat Cinta">Surat Cinta (Romantis)</option>
                  <option value="Ulang Tahun">Ulang Tahun</option>
                  <option value="Ucapan Selamat">Ucapan Selamat</option>
                  <option value="Hari Raya">Hari Raya</option>
                  <option value="Tahun Baru">Tahun Baru</option>
                  <option value="Hari Jadi">Hari Jadi (Anniversary)</option>
                  <option value="friendship">Friendship</option>
                  <option value="family">Family</option>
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
                disabled={savingTemplate}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {editingTemplate ? (
                  <>
                    <Pencil className="h-3.5 w-3.5" /> {savingTemplate ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" /> {savingTemplate ? 'Menyimpan...' : 'Tambah Template'}
                  </>
                )}
              </button>
            </div>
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
                      onClick={() => startEditTemplate(tpl)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1 font-semibold text-[#2C1E21] transition hover:border-[#8B2E46] hover:text-[#8B2E46] disabled:opacity-50"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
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
        <div className="mt-6 space-y-6">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {actionError}
            </div>
          )}

          <form
            onSubmit={handleSaveMusic}
            className="space-y-4 rounded-2xl border border-[#E5D7C6] bg-white p-5 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-[#2C1E21]">
                {editingMusic ? `Edit Musik: ${editingMusic.title}` : 'Tambah Musik Baru'}
              </h2>
              {editingMusic && (
                <button
                  type="button"
                  onClick={resetMusicForm}
                  className="text-xs font-semibold text-[#6E5D60] hover:text-[#2C1E21] hover:underline"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Judul Lagu</label>
                <input
                  type="text"
                  required
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  placeholder="Mis. Senja di Jakarta"
                  className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Artis / Komposer</label>
                <input
                  type="text"
                  value={musicArtist}
                  onChange={(e) => setMusicArtist(e.target.value)}
                  placeholder="Dearly Studio"
                  className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Durasi (detik)</label>
                <input
                  type="number"
                  min={0}
                  value={musicDuration}
                  onChange={(e) => setMusicDuration(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Sumber Audio</label>
                <select
                  value={musicSourceType}
                  onChange={(e) => setMusicSourceType(e.target.value as 'upload' | 'builtin')}
                  className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                >
                  <option value="upload">Upload File Audio (MP3 / OGG / WAV)</option>
                  <option value="builtin">Preset Synth Bawaan</option>
                </select>
              </div>

              <div>
                {musicSourceType === 'upload' ? (
                  <div>
                    <label className="mb-1 block font-semibold text-[#5C4B4E]">
                      {editingMusic && !editingMusic.storage_path.startsWith('builtin/')
                        ? 'Ganti File Audio (opsional)'
                        : 'Pilih File Audio (maks. 20 MB)'}
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#DFD3C3] bg-[#FAF6F0]/60 px-3 py-2 text-xs font-medium text-[#5C4B4E] hover:border-[#8B2E46]">
                      <Upload className="h-3.5 w-3.5 text-[#8B2E46]" />
                      <span className="truncate">
                        {musicFile
                          ? musicFile.name
                          : editingMusic && !editingMusic.storage_path.startsWith('builtin/')
                            ? 'File saat ini tetap dipakai'
                            : 'Pilih MP3 / OGG / WAV...'}
                      </span>
                      <input
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,.mp3,.ogg,.wav"
                        onChange={handleSelectMusicFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block font-semibold text-[#5C4B4E]">Preset Synth</label>
                    <select
                      value={musicBuiltinPath}
                      onChange={(e) => setMusicBuiltinPath(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                    >
                      {BUILTIN_MUSIC_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 font-medium text-[#2C1E21]">
                  <input
                    type="checkbox"
                    checked={musicPremium}
                    onChange={(e) => setMusicPremium(e.target.checked)}
                  />
                  Premium (Plus)
                </label>

                <button
                  type="submit"
                  disabled={savingMusic}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2 font-semibold text-white hover:bg-[#6D2135] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {savingMusic
                    ? 'Menyimpan...'
                    : editingMusic
                      ? 'Simpan Perubahan'
                      : 'Tambah Musik'}
                </button>
              </div>
            </div>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            {data.musicTracks.map((trk) => {
              const isBusy = busyMusicId === trk.id;
              const isBuiltin = trk.storage_path.startsWith('builtin/');
              return (
                <div
                  key={trk.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D7C6] bg-white p-4 text-xs"
                >
                  <div className="min-w-0 flex-1">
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
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          trk.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {trk.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#6E5D60]">
                      {trk.artist} · {trk.duration_seconds} dtk ·{' '}
                      {isBuiltin ? 'Synth Bawaan' : 'File Audio'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMusicPreview(trk)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-[#FAF6F0] px-2.5 py-1 font-semibold text-[#7A2840] hover:border-[#7A2840]"
                      title="Putar pratinjau"
                    >
                      {playingMusicId === trk.id ? (
                        <>
                          <Square className="h-3 w-3 fill-current" /> Stop
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" /> Putar
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEditMusic(trk)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-2.5 py-1 font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46] disabled:opacity-50"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleMusic(trk)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold transition disabled:opacity-50 ${
                        trk.is_active
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {trk.is_active ? (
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
                      onClick={() => handleDeleteMusic(trk)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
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

      {tab === 'announcement' && (
        <form
          onSubmit={handleSaveMaintenance}
          className="mt-6 space-y-6 rounded-3xl border border-[#E5D7C6] bg-white p-6 text-xs shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8DC] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C59B48]/20 text-[#8C6821]">
                <Megaphone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#2C1E21]">
                  Pengumuman &amp; Maintenance Dearly Plus
                </h2>
                <p className="text-[#6E5D60]">
                  Atur banner pengumuman dan kunci sementara tombol upgrade Dearly Plus saat gateway pembayaran sedang pemeliharaan.
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                maintForm.enabled
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {maintForm.enabled ? 'Mode Maintenance Aktif' : 'Normal (Nonaktif)'}
            </span>
          </div>

          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
              {actionError}
            </div>
          )}

          {/* Toggles */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-3.5">
              <input
                type="checkbox"
                checked={maintForm.enabled}
                onChange={(e) =>
                  setMaintForm((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 accent-[#8B2E46]"
              />
              <div>
                <p className="font-semibold text-[#2C1E21]">Aktifkan Pengumuman Plus</p>
                <p className="mt-0.5 text-[11px] text-[#6E5D60]">
                  Sakelar utama untuk mengaktifkan mode maintenance Dearly Plus.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-3.5">
              <input
                type="checkbox"
                checked={maintForm.banner_enabled}
                disabled={!maintForm.enabled}
                onChange={(e) =>
                  setMaintForm((prev) => ({ ...prev, banner_enabled: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 accent-[#8B2E46]"
              />
              <div>
                <p className="font-semibold text-[#2C1E21]">Tampilkan Banner Atas</p>
                <p className="mt-0.5 text-[11px] text-[#6E5D60]">
                  Munculkan pita pengumuman di bawah navbar (otomatis sembunyi di halaman penerima surat).
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-3.5">
              <input
                type="checkbox"
                checked={maintForm.block_checkout}
                disabled={!maintForm.enabled}
                onChange={(e) =>
                  setMaintForm((prev) => ({ ...prev, block_checkout: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 accent-[#8B2E46]"
              />
              <div>
                <p className="font-semibold text-[#2C1E21]">Kunci Checkout Baru</p>
                <p className="mt-0.5 text-[11px] text-[#6E5D60]">
                  Menonaktifkan tombol pembayaran baru Dearly Plus di UI &amp; Edge Function.
                </p>
              </div>
            </label>
          </div>

          {/* Indonesian & English Copy */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-[#EFE8DC] bg-[#FFFDF9] p-4">
              <p className="font-semibold text-[#8B2E46]">Teks Bahasa Indonesia</p>
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Judul</label>
                <input
                  type="text"
                  value={maintForm.title_id}
                  onChange={(e) =>
                    setMaintForm((prev) => ({ ...prev, title_id: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Isi Pengumuman</label>
                <textarea
                  rows={3}
                  value={maintForm.message_id}
                  onChange={(e) =>
                    setMaintForm((prev) => ({ ...prev, message_id: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#EFE8DC] bg-[#FFFDF9] p-4">
              <p className="font-semibold text-[#8B2E46]">English Text</p>
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Title</label>
                <input
                  type="text"
                  value={maintForm.title_en}
                  onChange={(e) =>
                    setMaintForm((prev) => ({ ...prev, title_en: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#5C4B4E]">Message</label>
                <textarea
                  rows={3}
                  value={maintForm.message_en}
                  onChange={(e) =>
                    setMaintForm((prev) => ({ ...prev, message_en: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2"
                />
              </div>
            </div>
          </div>

          {/* Live Banner Preview */}
          <div className="rounded-2xl border border-[#E5D3A8] bg-[#FFF9EC] p-4 text-[#6B4E16]">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#8C6821]">
              Pratinjau Pengumuman:
            </p>
            <p className="leading-relaxed">
              <strong className="font-semibold text-[#4E370D]">{maintForm.title_id}:</strong>{' '}
              {maintForm.message_id}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingMaint}
              className="rounded-full bg-[#8B2E46] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#6D2135] disabled:opacity-50"
            >
              {savingMaint ? 'Menyimpan...' : 'Simpan Pengaturan Pengumuman'}
            </button>
          </div>
        </form>
      )}
      {(() => {
        const viewingLetter = viewingLetterId
          ? data.letters.find((x) => x.id === viewingLetterId) ?? null
          : null;
        const viewingCreator = viewingLetter
          ? data.profiles.find((p) => p.id === viewingLetter.user_id) ?? null
          : null;
        return (
          <AdminLetterViewerModal
            letter={viewingLetter}
            creator={viewingCreator}
            musicTracks={data.musicTracks}
            onClose={() => setViewingLetterId(null)}
            onOpenActivity={(ltr) => setActivityLetter(ltr)}
            onToggleDisable={async (ltr) => {
              await api.adminDisableLetter(ltr.id, !ltr.is_active);
              await refresh();
            }}
          />
        );
      })()}

      <LetterActivityModal
        letter={activityLetter}
        onClose={() => setActivityLetter(null)}
      />
    </div>
  );
}
