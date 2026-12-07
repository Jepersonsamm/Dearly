import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Copy,
  Crown,
  Eye,
  ImagePlus,
  Lock,
  Music,
  Palette,
  Play,
  Save,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { getEffectiveLimits } from '@/lib/planLimits';
import { stripHtml } from '@/lib/sanitize';
import { DEFAULT_DESIGN_CONFIG } from '@/lib/demoStore';
import { AmbientSynthPlayer } from '@/lib/audioSynth';
import { useAuthStore } from '@/hooks/useAuthStore';
import {
  AnimationEffect,
  Letter,
  LetterDesignConfig,
  LetterMedia,
  OrnamentType,
  PaperStyle,
} from '@/types';
import { RichTextEditor } from './RichTextEditor';
import { VoiceRecorder } from '../media/VoiceRecorder';
import { InteractiveEnvelope } from '../envelope/InteractiveEnvelope';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDate } from '@/lib/utils';

type EditorTab = 'design' | 'media' | 'share';

export function LetterEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { profile, subscription } = useAuthStore();
  const queryClient = useQueryClient();

  const [letterId, setLetterId] = useState<string | undefined>(id);
  const [letterRecord, setLetterRecord] = useState<Letter | null>(null);
  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [musicTrackId, setMusicTrackId] = useState<string | null>(null);
  const [designConfig, setDesignConfig] = useState<LetterDesignConfig>(DEFAULT_DESIGN_CONFIG);
  const [media, setMedia] = useState<LetterMedia[]>([]);

  const [activeTab, setActiveTab] = useState<EditorTab>('design');
  const [saving, setSaving] = useState(false);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Security & Share state
  const [linkPassword, setLinkPassword] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  const limits = getEffectiveLimits(subscription);

  const synthRef = useRef<AmbientSynthPlayer | null>(null);
  const isLoadedRef = useRef(false);
  const autosaveTimerRef = useRef<number | null>(null);

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.listTemplates(false),
  });

  const { data: musicTracks = [] } = useQuery({
    queryKey: ['musicTracks'],
    queryFn: () => api.listMusicTracks(false),
  });

  const { data: userLetters = [] } = useQuery({
    queryKey: ['letters', profile?.id],
    queryFn: () => api.listLetters(profile!.id),
    enabled: Boolean(profile) && !id,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['letterEvents', letterId],
    queryFn: () => api.listLetterEvents(letterId!),
    enabled: Boolean(letterId),
  });

  useEffect(() => {
    return () => {
      synthRef.current?.stop();
    };
  }, []);

  // Load existing letter or template seed
  useEffect(() => {
    if (!profile) return;
    isLoadedRef.current = false;

    if (id) {
      setLetterId(id);
      Promise.all([api.getLetter(profile.id, id), api.listLetterMedia(id)]).then(
        ([ltr, med]) => {
          if (!ltr) {
            navigate('/letters');
            return;
          }
          setLetterRecord(ltr);
          setTitle(ltr.title);
          setRecipientName(ltr.recipient_name);
          setContent(ltr.content);
          setTemplateId(ltr.template_id);
          setMusicTrackId(ltr.music_track_id);
          setDesignConfig({ ...DEFAULT_DESIGN_CONFIG, ...ltr.design_config });
          setMedia(med);
          if (ltr.last_share_token) {
            setShareUrl(`${window.location.origin}/letter/${ltr.last_share_token}`);
          }
          if (ltr.expires_at) setExpiresAt(ltr.expires_at.slice(0, 16));
          if (ltr.scheduled_at) setScheduledAt(ltr.scheduled_at.slice(0, 16));
          if (ltr.max_views) setMaxViews(String(ltr.max_views));
          isLoadedRef.current = true;
        }
      );
    } else {
      const tplParam = searchParams.get('templateId');
      if (tplParam && templates.length > 0) {
        const tpl = templates.find((x) => x.id === tplParam);
        if (tpl) {
          if (tpl.is_premium && !limits.premium_templates) {
            setEditorError(`Template "${tpl.name}" khusus untuk paket Dearly Plus.`);
          } else {
            setTemplateId(tpl.id);
            setDesignConfig({ ...DEFAULT_DESIGN_CONFIG, ...tpl.design_config });
          }
        }
      }
      isLoadedRef.current = true;
    }
  }, [id, profile, templates.length, limits.premium_templates]);

  const ensureLetterCreated = async (): Promise<string> => {
    if (!profile) throw new Error('Not authenticated');
    if (letterId) return letterId;

    const created = await api.createLetter(profile.id, {
      title: title || 'Surat Tanpa Judul',
      recipient_name: recipientName,
      content,
      template_id: templateId,
      music_track_id: musicTrackId,
      design_config: designConfig,
    });
    setLetterId(created.id);
    setLetterRecord(created);
    navigate(`/letters/${created.id}/edit`, { replace: true });
    return created.id;
  };

  const handleSave = async (silent = false) => {
    if (!profile) return;
    if (!silent) {
      setSaving(true);
      setEditorError(null);
    }
    try {
      if (!letterId) {
        await ensureLetterCreated();
      } else {
        const updated = await api.updateLetter(profile.id, letterId, {
          title: title || 'Surat Tanpa Judul',
          recipient_name: recipientName,
          content,
          template_id: templateId,
          music_track_id: musicTrackId,
          design_config: designConfig,
        });
        setLetterRecord(updated);
      }
      setSavedLabel(t('editor.savedAt'));
      queryClient.invalidateQueries({ queryKey: ['letters', profile.id] });
    } catch (err) {
      if (!silent) setEditorError((err as Error).message);
    } finally {
      if (!silent) setSaving(false);
    }
  };

  // Debounced autosave for existing letters
  useEffect(() => {
    if (!isLoadedRef.current || !letterId || !profile) return;
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      handleSave(true);
    }, 1500);
    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [title, recipientName, content, designConfig, musicTrackId]);

  const maxPhotos = limits.max_photos_per_letter;
  const maxVoiceSeconds = limits.max_voice_seconds;
  const letterQuotaReached =
    !letterId && limits.max_letters >= 0 && userLetters.length >= limits.max_letters;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setMediaError(null);

    const existingPhotos = media.filter((m) => m.media_type === 'image');
    if (existingPhotos.length >= maxPhotos) {
      setMediaError(`Batas foto paket Anda saat ini maksimal ${maxPhotos} foto per surat.`);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setMediaError('Format gambar harus JPG, PNG, WebP, atau GIF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMediaError('Ukuran foto maksimal 10 MB.');
      return;
    }

    const activeId = await ensureLetterCreated();
    const uploaded = await api.uploadLetterMedia(profile.id, activeId, 'image', file, file.name);
    setMedia((prev) => [...prev, uploaded]);
    e.target.value = '';
  };

  const handleVoiceUpload = async (blob: Blob, filename: string, duration: number) => {
    if (!profile) return;
    setMediaError(null);
    const activeId = await ensureLetterCreated();
    const uploaded = await api.uploadLetterMedia(
      profile.id,
      activeId,
      'voice',
      blob,
      filename,
      duration
    );
    setMedia((prev) => [...prev, uploaded]);
  };

  const handleDeleteMedia = async (item: LetterMedia) => {
    await api.removeLetterMedia(item);
    setMedia((prev) => prev.filter((m) => m.id !== item.id));
  };

  const handlePublish = async () => {
    if (!profile) return;
    setPublishing(true);
    try {
      const activeId = await ensureLetterCreated();
      await api.updateLetter(profile.id, activeId, {
        title: title || 'Surat Tanpa Judul',
        recipient_name: recipientName,
        content,
        template_id: templateId,
        music_track_id: musicTrackId,
        design_config: designConfig,
      });

      const res = await api.publishLetter(profile.id, {
        letterId: activeId,
        password: linkPassword.trim() || null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        maxViews: maxViews ? Number(maxViews) : null,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      });

      setLetterRecord(res.letter);
      setShareUrl(`${window.location.origin}/letter/${res.shareToken}`);
      queryClient.invalidateQueries({ queryKey: ['letters', profile.id] });
      queryClient.invalidateQueries({ queryKey: ['letterEvents', activeId] });
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setPublishing(false);
    }
  };

  const toggleTrackPreview = (trackId: string, storagePath: string) => {
    if (playingTrackId === trackId) {
      synthRef.current?.stop();
      setPlayingTrackId(null);
      return;
    }
    if (storagePath.startsWith('builtin/')) {
      if (!synthRef.current) synthRef.current = new AmbientSynthPlayer();
      synthRef.current.start(storagePath, designConfig.musicVolume ?? 0.45);
      setPlayingTrackId(trackId);
    }
  };

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCancel = () => {
    const hasUnsavedInput =
      !letterId &&
      (title.trim().length > 0 || recipientName.trim().length > 0 || stripHtml(content).length > 0);
    if (hasUnsavedInput && !window.confirm(t('editor.confirmCancel'))) {
      return;
    }
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    synthRef.current?.stop();
    setPlayingTrackId(null);
    navigate('/letters');
  };

  const selectedTrack = musicTracks.find((m) => m.id === musicTrackId) ?? null;
  const photos = media.filter((m) => m.media_type === 'image');
  const voices = media.filter((m) => m.media_type === 'voice' || m.media_type === 'audio');
  const lang = i18n.language === 'en' ? 'en' : 'id';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {letterQuotaReached && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-[#C59B48]" />
            <span>
              Kuota surat paket Free sudah penuh ({userLetters.length}/{limits.max_letters} surat). Tingkatkan ke Dearly Plus untuk surat tanpa batas.
            </span>
          </div>
          <Link
            to="/pricing"
            className="rounded-full bg-[#8B2E46] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6D2135]"
          >
            Lihat Dearly Plus
          </Link>
        </div>
      )}

      {editorError && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <span>{editorError}</span>
          <Link to="/pricing" className="font-semibold underline">
            Dearly Plus →
          </Link>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D7C6] bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-xl font-bold text-[#2C1E21]">
            {letterId ? t('editor.editTitle') : t('editor.createTitle')}
          </h1>
          {letterRecord && <StatusBadge status={letterRecord.status} />}
          {savedLabel && <span className="text-xs text-[#5B7065]">{savedLabel}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD3C3] bg-white px-4 py-2 text-xs font-semibold text-[#6E5D60] hover:border-rose-300 hover:text-rose-700"
          >
            <X className="h-3.5 w-3.5" />
            {t('editor.cancel')}
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD3C3] bg-white px-4 py-2 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46]"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t('editor.saving') : t('editor.saveDraft')}
          </button>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8B2E46]/40 bg-[#FAF6F0] px-4 py-2 text-xs font-semibold text-[#8B2E46] hover:bg-[#8B2E46]/10"
          >
            <Eye className="h-3.5 w-3.5" />
            {t('editor.previewMode')}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('share')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D2135]"
          >
            <Send className="h-3.5 w-3.5" />
            {t('editor.publishNow')}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Letter Composition */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="grid gap-4 rounded-2xl border border-[#E5D7C6] bg-white p-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C4B4E]">
                {t('editor.letterTitle')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untukmu yang selalu kuingat..."
                className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2 text-sm font-medium focus:border-[#8B2E46] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C4B4E]">
                {t('editor.recipientName')}
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Raka / Sahabatku / Ibu..."
                className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2 text-sm font-medium focus:border-[#8B2E46] focus:outline-none"
              />
            </div>
          </div>

          <RichTextEditor
            value={content}
            onChange={setContent}
            placeholder={t('editor.contentPlaceholder')}
            fontFamily={designConfig.fontFamily}
            textColor={designConfig.textColor}
            paperStyle={designConfig.paperStyle}
          />

          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
            <label className="mb-1 block text-xs font-semibold text-[#5C4B4E]">
              {t('editor.signature')}
            </label>
            <input
              type="text"
              value={designConfig.signature}
              onChange={(e) =>
                setDesignConfig((prev) => ({ ...prev, signature: e.target.value }))
              }
              className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2 font-['Caveat'] text-xl focus:border-[#8B2E46] focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Design / Media / Publish Controls */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="rounded-3xl border border-[#E5D7C6] bg-white p-5 shadow-xs">
            <div className="mb-5 grid grid-cols-3 gap-1 rounded-2xl bg-[#FAF6F0] p-1">
              {(
                [
                  { id: 'design', label: t('editor.designTab'), icon: Palette },
                  { id: 'media', label: t('editor.mediaTab'), icon: Music },
                  { id: 'share', label: t('editor.shareTab'), icon: Lock },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-white text-[#8B2E46] shadow-xs'
                      : 'text-[#6E5D60] hover:text-[#2C1E21]'
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span className="truncate">{tab.label}</span>
                </button>
              ))}
            </div>

            {activeTab === 'design' && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="mb-1.5 block font-semibold text-[#5C4B4E]">
                    {t('editor.paperStyle')}
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {(
                      [
                        { id: 'paper-cream', label: 'Cream', bg: '#FFFDF8' },
                        { id: 'paper-vintage', label: 'Vintage', bg: '#F6ECD9' },
                        { id: 'paper-blush', label: 'Blush', bg: '#FDF2F4' },
                        { id: 'paper-sage', label: 'Sage', bg: '#F2F6F3' },
                        { id: 'paper-midnight', label: 'Night', bg: '#1F1B24' },
                      ] as { id: PaperStyle; label: string; bg: string }[]
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setDesignConfig((prev) => ({
                            ...prev,
                            paperStyle: p.id,
                            textColor: p.id === 'paper-midnight' ? '#F5EDE2' : '#2C1E21',
                          }))
                        }
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 ${
                          designConfig.paperStyle === p.id
                            ? 'border-[#8B2E46] ring-2 ring-[#8B2E46]/20'
                            : 'border-[#DFD3C3]'
                        }`}
                      >
                        <span
                          className="h-6 w-full rounded-md border border-black/10"
                          style={{ backgroundColor: p.bg }}
                        />
                        <span className="text-[10px] font-medium">{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#5C4B4E]">
                    {t('editor.fontFamily')}
                  </label>
                  <select
                    value={designConfig.fontFamily}
                    onChange={(e) =>
                      setDesignConfig((prev) => ({
                        ...prev,
                        fontFamily: e.target.value as LetterDesignConfig['fontFamily'],
                      }))
                    }
                    className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs"
                  >
                    <option value="Playfair Display">Playfair Display (Editorial)</option>
                    <option value="Cormorant Garamond">Cormorant Garamond (Classic)</option>
                    <option value="Lora">Lora (Warm Serif)</option>
                    <option value="Caveat">Caveat (Handwriting)</option>
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans (Modern)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block font-semibold text-[#5C4B4E]">
                      {t('editor.fontSize')}
                    </label>
                    <select
                      value={designConfig.fontSize}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          fontSize: e.target.value as LetterDesignConfig['fontSize'],
                        }))
                      }
                      className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs"
                    >
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-semibold text-[#5C4B4E]">
                      {t('editor.ornament')}
                    </label>
                    <select
                      value={designConfig.ornament}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          ornament: e.target.value as OrnamentType,
                        }))
                      }
                      className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs"
                    >
                      <option value="floral">Floral</option>
                      <option value="hearts">Hearts</option>
                      <option value="stars">Stars</option>
                      <option value="botanical">Botanical</option>
                      <option value="none">None</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#5C4B4E]">
                      {t('editor.textColor')}
                    </label>
                    <input
                      type="color"
                      value={designConfig.textColor}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, textColor: e.target.value }))
                      }
                      className="h-9 w-full cursor-pointer rounded-lg border border-[#DFD3C3]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#5C4B4E]">
                      {t('editor.envelopeColor')}
                    </label>
                    <input
                      type="color"
                      value={designConfig.envelopeColor}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, envelopeColor: e.target.value }))
                      }
                      className="h-9 w-full cursor-pointer rounded-lg border border-[#DFD3C3]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#5C4B4E]">
                      {t('editor.sealColor')}
                    </label>
                    <input
                      type="color"
                      value={designConfig.sealColor}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, sealColor: e.target.value }))
                      }
                      className="h-9 w-full cursor-pointer rounded-lg border border-[#DFD3C3]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#5C4B4E]">
                    {t('editor.animationEffect')}
                  </label>
                  <select
                    value={designConfig.animationEffect}
                    onChange={(e) =>
                      setDesignConfig((prev) => ({
                        ...prev,
                        animationEffect: e.target.value as AnimationEffect,
                      }))
                    }
                    className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs"
                  >
                    <option value="petals">Floating Petals</option>
                    <option value="confetti">Gentle Confetti</option>
                    <option value="typewriter">Classic Calm</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-5 text-xs">
                {mediaError && (
                  <div className="rounded-xl bg-rose-50 p-3 text-rose-700">{mediaError}</div>
                )}

                {/* Photos */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-semibold text-[#2C1E21]">
                      {t('editor.photos')} ({photos.length}/{maxPhotos})
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FAF6F0] px-3 py-1.5 font-semibold text-[#8B2E46] hover:bg-[#8B2E46]/10">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {t('editor.uploadPhoto')}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((p) => (
                        <div key={p.id} className="group relative overflow-hidden rounded-xl border">
                          {p.signedUrl && (
                            <img
                              src={p.signedUrl}
                              alt={p.original_filename}
                              className="h-20 w-full object-cover"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(p)}
                            className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-90 hover:bg-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Background Music */}
                <div className="border-t border-[#EAE0D2] pt-4">
                  <label className="mb-2 block font-semibold text-[#2C1E21]">
                    {t('editor.music')}
                  </label>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        synthRef.current?.stop();
                        setPlayingTrackId(null);
                        setMusicTrackId(null);
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-left ${
                        musicTrackId === null
                          ? 'border-[#8B2E46] bg-[#FAF6F0] font-semibold'
                          : 'border-[#EAE0D2]'
                      }`}
                    >
                      {t('editor.noMusic')}
                    </button>

                    {musicTracks.map((trk) => {
                      const locked = trk.is_premium && !limits.premium_templates;
                      return (
                        <div
                          key={trk.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                            musicTrackId === trk.id
                              ? 'border-[#8B2E46] bg-[#FAF6F0]'
                              : 'border-[#EAE0D2]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (locked) {
                                setMediaError(
                                  `Track "${trk.title}" khusus untuk paket Dearly Plus.`
                                );
                                return;
                              }
                              setMediaError(null);
                              setMusicTrackId(trk.id);
                            }}
                            className="flex-1 text-left"
                          >
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-[#2C1E21]">{trk.title}</p>
                              {trk.is_premium && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C59B48]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#8C6821]">
                                  <Crown className="h-2.5 w-2.5" />
                                  Plus
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#6E5D60]">{trk.artist}</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleTrackPreview(trk.id, trk.storage_path)}
                            className="ml-2 rounded-full bg-white p-1.5 text-[#8B2E46] shadow-xs"
                            title="Preview audio"
                          >
                            {playingTrackId === trk.id ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Play className="h-3 w-3 fill-current" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Voice Note */}
                <div className="border-t border-[#EAE0D2] pt-4">
                  <p className="mb-2 font-semibold text-[#2C1E21]">{t('editor.voiceNote')}</p>
                  <VoiceRecorder maxSeconds={maxVoiceSeconds} onRecorded={handleVoiceUpload} />
                  {voices.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {voices.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center gap-2 rounded-xl border border-[#EAE0D2] bg-[#FAF6F0] p-2"
                        >
                          {v.signedUrl && (
                            <audio controls src={v.signedUrl} className="h-8 flex-1" />
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(v)}
                            className="rounded-full p-1.5 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'share' && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#5C4B4E]">
                    {t('editor.linkPassword')}
                  </label>
                  <input
                    type="password"
                    value={linkPassword}
                    onChange={(e) => setLinkPassword(e.target.value)}
                    placeholder="Kosongkan jika tanpa password"
                    className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#5C4B4E]">
                    {t('editor.expiresAt')}
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#5C4B4E]">
                    {t('editor.maxViews')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxViews}
                    onChange={(e) => setMaxViews(e.target.value)}
                    placeholder="Contoh: 5"
                    className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="font-semibold text-[#5C4B4E]">
                      {t('editor.scheduledAt')}
                    </label>
                    {!limits.scheduled_send && (
                      <Link
                        to="/pricing"
                        className="inline-flex items-center gap-0.5 rounded-full bg-[#C59B48]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8C6821] hover:underline"
                      >
                        <Crown className="h-2.5 w-2.5" />
                        Dearly Plus
                      </Link>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    disabled={!limits.scheduled_send}
                    value={limits.scheduled_send ? scheduledAt : ''}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD3C3] px-3 py-2 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
                  />
                </div>

                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublish}
                  className="w-full rounded-full bg-[#8B2E46] py-2.5 text-xs font-semibold text-white hover:bg-[#6D2135] disabled:opacity-60"
                >
                  {scheduledAt && new Date(scheduledAt).getTime() > Date.now()
                    ? t('editor.scheduleSend')
                    : t('editor.publishNow')}
                </button>

                {shareUrl && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="font-semibold text-emerald-900">{t('editor.shareReady')}</p>
                    <p className="mt-1 text-[11px] text-emerald-800">
                      {t('editor.tokenOnceNotice')}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={copyShareUrl}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#5B7065] px-3 py-1.5 font-semibold text-white"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? t('editor.copied') : t('editor.copyLink')}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`Ada surat digital untukmu di Dearly: ${shareUrl}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#25D366] px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        {t('editor.shareWhatsApp')}
                      </a>
                      <a
                        href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent('Ada surat digital untukmu di Dearly')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#229ED9] px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        {t('editor.shareTelegram')}
                      </a>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-[#5B7065] px-3 py-1 text-[11px] font-semibold text-[#5B7065]"
                      >
                        {t('letters.preview')}
                      </a>
                    </div>
                  </div>
                )}

                {events.length > 0 && (
                  <div className="border-t border-[#EAE0D2] pt-3">
                    <p className="mb-2 font-semibold text-[#5C4B4E]">Activity Log</p>
                    <ul className="space-y-1 text-[11px] text-[#6E5D60]">
                      {events.slice(0, 6).map((ev) => (
                        <li key={ev.id} className="flex justify-between">
                          <span>{ev.event_type}</span>
                          <span>{formatDate(ev.created_at, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF6F0]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
            <span className="rounded-full bg-[#8B2E46]/10 px-3 py-1 text-xs font-semibold text-[#8B2E46]">
              {t('editor.previewMode')}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-full border border-[#DFD3C3] bg-white p-2 text-[#2C1E21] hover:border-[#8B2E46]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <InteractiveEnvelope
            title={title || 'Judul Surat'}
            recipientName={recipientName}
            content={content}
            designConfig={designConfig}
            media={media}
            musicTrack={selectedTrack}
          />
        </div>
      )}
    </div>
  );
}
