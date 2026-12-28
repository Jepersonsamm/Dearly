import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Copy,
  Crown,
  Eye,
  Flower2,
  Heart,
  HelpCircle,
  ImagePlus,
  LayoutGrid,
  ListOrdered,
  Lock,
  Mail,
  Mic,
  Minus,
  Music,
  Pencil,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  Sparkles,
  Square,
  Sticker,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { getEffectiveLimits, isPlusSubscription } from '@/lib/planLimits';
import { sanitizeLetterHtml, stripHtml } from '@/lib/sanitize';
import { getOccasionSample } from '@/lib/occasions';
import { decodeUrlParam, encodeUrlParam } from '@/lib/urlParam';
import { DEFAULT_DESIGN_CONFIG } from '@/lib/demoStore';
import { AmbientSynthPlayer } from '@/lib/audioSynth';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
import {
  AnimationEffect,
  Letter,
  LetterDesignConfig,
  LetterMedia,
  LetterSticker,
  OrnamentType,
  PaperStyle,
  SealStyle,
} from '@/types';
import { RichTextEditor } from './RichTextEditor';
import { VoiceRecorder } from '../media/VoiceRecorder';
import { InteractiveEnvelope } from '../envelope/InteractiveEnvelope';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ScrapbookAlbumView } from '@/components/shared/ScrapbookAlbumView';
import { QrCodeModal } from '@/components/shared/QrCodeModal';
import { SignaturePad } from '@/components/shared/SignaturePad';
import {
  DateTimePreset,
  ModernDateTimePicker,
  isoToLocalValue,
} from '@/components/shared/ModernDateTimePicker';
import {
  LetterStickersLayer,
  STICKER_CATALOG,
  StickerGraphic,
  StickerGroup,
} from '@/components/shared/LetterStickers';
import {
  CornerOrnaments,
  LuxuryWatermark,
  PaperGrainOverlay,
  PolaroidPhoto,
  PostageStamp,
} from '@/components/shared/StationeryDecor';
import { formatDate } from '@/lib/utils';

type ComposeTab = 'compose' | 'media' | 'share';

const SEAL_SWATCHES = ['#8B2E46', '#C59B48', '#4E6557', '#D6A5AC'];

const EXPIRY_PRESETS: DateTimePreset[] = [
  {
    labelId: '24 Jam',
    labelEn: '24 Hours',
    getDate: () => {
      const d = new Date(Date.now() + 24 * 3600_000);
      d.setMinutes(0, 0, 0);
      return d;
    },
  },
  {
    labelId: '3 Hari',
    labelEn: '3 Days',
    getDate: () => {
      const d = new Date(Date.now() + 3 * 24 * 3600_000);
      d.setHours(23, 55, 0, 0);
      return d;
    },
  },
  {
    labelId: '7 Hari',
    labelEn: '7 Days',
    getDate: () => {
      const d = new Date(Date.now() + 7 * 24 * 3600_000);
      d.setHours(23, 55, 0, 0);
      return d;
    },
  },
  {
    labelId: '30 Hari',
    labelEn: '30 Days',
    getDate: () => {
      const d = new Date(Date.now() + 30 * 24 * 3600_000);
      d.setHours(23, 55, 0, 0);
      return d;
    },
  },
];

const SCHEDULE_PRESETS: DateTimePreset[] = [
  {
    labelId: '+1 Jam',
    labelEn: '+1 Hour',
    getDate: () => {
      const d = new Date(Date.now() + 3600_000);
      d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
      return d;
    },
  },
  {
    labelId: 'Malam Ini 20:00',
    labelEn: 'Tonight 20:00',
    getDate: () => {
      const d = new Date();
      if (d.getHours() >= 20) d.setDate(d.getDate() + 1);
      d.setHours(20, 0, 0, 0);
      return d;
    },
  },
  {
    labelId: 'Tengah Malam 00:00',
    labelEn: 'Midnight 00:00',
    getDate: () => {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(0, 0, 0, 0);
      return d;
    },
  },
  {
    labelId: 'Besok 09:00',
    labelEn: 'Tomorrow 09:00',
    getDate: () => {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
];

export function LetterEditorPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = rawId ? decodeUrlParam(rawId) ?? undefined : undefined;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { profile, subscription } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [letterId, setLetterId] = useState<string | undefined>(id);
  const [letterRecord, setLetterRecord] = useState<Letter | null>(null);
  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [musicTrackId, setMusicTrackId] = useState<string | null>(null);
  const [designConfig, setDesignConfig] = useState<LetterDesignConfig>({
    ...DEFAULT_DESIGN_CONFIG,
    format: searchParams.get('format') === 'scrapbook' ? 'scrapbook' : 'letter',
    scrapbookLayout: 'board',
    dateLine: 'Jakarta, 9 Desember 2026',
    salutation: 'Untukmu, di setiap senja yang kita lalui,',
    closingLine: 'Dengan seluruh rindu dan kasih,',
    signature: 'Samuel',
    postscript: '',
    showStamp: false,
    showCorners: false,
    isPlusEdition: false,
  });
  const [media, setMedia] = useState<LetterMedia[]>([]);

  const [activeTab, setActiveTab] = useState<ComposeTab>('compose');
  const [showAdvancedStyle, setShowAdvancedStyle] = useState(false);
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
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [stickerFilter, setStickerFilter] = useState<'all' | StickerGroup>('all');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [deletingLetter, setDeletingLetter] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  const limits = getEffectiveLimits(subscription, profile?.bonus_letter_slots);
  const isPlus = isPlusSubscription(subscription);
  const [legacyPlusLocked, setLegacyPlusLocked] = useState(false);
  const legacyPlusConfigRef = useRef<Partial<LetterDesignConfig> | null>(null);
  const synthRef = useRef<AmbientSynthPlayer | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const isLoadedRef = useRef(false);
  const autosaveTimerRef = useRef<number | null>(null);
  const createdImplicitlyRef = useRef(false);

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
      audioPreviewRef.current?.pause();
    };
  }, []);

  // Load existing letter or template seed
  useEffect(() => {
    if (!profile) return;
    if (rawId && !id) {
      navigate('/letters', { replace: true });
      return;
    }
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
          const mergedDesign: LetterDesignConfig = {
            ...DEFAULT_DESIGN_CONFIG,
            ...ltr.design_config,
          };
          if (
            mergedDesign.closingLine &&
            mergedDesign.signature === mergedDesign.closingLine
          ) {
            mergedDesign.signature = profile.display_name || '';
          }
          const hasLegacyPlus = Boolean(
            ltr.design_config?.isPlusEdition ||
              ltr.design_config?.postscript?.trim() ||
              (ltr.design_config?.animationEffect && ltr.design_config.animationEffect !== 'none') ||
              (ltr.design_config?.signatureMode === 'drawn' && ltr.design_config?.signatureDataUrl)
          );
          if (hasLegacyPlus) {
            legacyPlusConfigRef.current = {
              isPlusEdition: ltr.design_config?.isPlusEdition,
              showStamp: ltr.design_config?.showStamp,
              showCorners: ltr.design_config?.showCorners,
              animationEffect: ltr.design_config?.animationEffect,
              postscript: ltr.design_config?.postscript,
              signatureMode: ltr.design_config?.signatureMode,
              signatureDataUrl: ltr.design_config?.signatureDataUrl,
            };
            setLegacyPlusLocked(!isPlus);
          } else {
            legacyPlusConfigRef.current = null;
            setLegacyPlusLocked(false);
          }
          setDesignConfig(mergedDesign);
          setMedia(med);
          if (ltr.last_share_token) {
            setShareUrl(`${window.location.origin}/letter/${ltr.last_share_token}`);
          }
          if (ltr.expires_at) setExpiresAt(isoToLocalValue(ltr.expires_at));
          if (ltr.scheduled_at) setScheduledAt(isoToLocalValue(ltr.scheduled_at));
          if (ltr.max_views) setMaxViews(String(ltr.max_views));
          isLoadedRef.current = true;
        }
      );
    } else {
      const requestedFormat = searchParams.get('format') === 'scrapbook' ? 'scrapbook' : 'letter';
      const tplParam = decodeUrlParam(searchParams.get('templateId'));
      const matchedTpl = tplParam
        ? templates.find((x) => x.id === tplParam)
        : templates.find((x) => !x.is_premium);
      if (matchedTpl) {
        if (matchedTpl.is_premium && !limits.premium_templates) {
          setEditorError(`Template "${matchedTpl.name}" khusus untuk paket Dearly Plus.`);
        } else {
          setTemplateId(matchedTpl.id);
          const occasionSample = getOccasionSample(matchedTpl.category, i18n.language === 'en');
          setDesignConfig((prev) => ({
            ...prev,
            ...matchedTpl.design_config,
            format: requestedFormat,
            scrapbookLayout: prev.scrapbookLayout ?? 'board',
            scrapbookSubtitle:
              requestedFormat === 'scrapbook'
                ? prev.scrapbookSubtitle || 'Recap Momen & Kenangan Bersama'
                : prev.scrapbookSubtitle,
            dateLine: prev.dateLine || 'Jakarta, 9 Desember 2026',
            salutation:
              requestedFormat === 'scrapbook'
                ? 'Kumpulan momen pilihan kita,'
                : occasionSample.salutation,
            closingLine: matchedTpl.design_config.signature || occasionSample.closingLine,
            signature: profile.display_name || occasionSample.signature,
            isPlusEdition: isPlus,
            showStamp: isPlus,
            showCorners: isPlus,
            animationEffect: isPlus ? matchedTpl.design_config.animationEffect : 'none',
          }));
        }
      } else if (requestedFormat === 'scrapbook') {
        setDesignConfig((prev) => ({
          ...prev,
          format: 'scrapbook',
          scrapbookLayout: prev.scrapbookLayout ?? 'board',
          scrapbookSubtitle: prev.scrapbookSubtitle || 'Recap Momen & Kenangan Bersama',
        }));
      }
      isLoadedRef.current = true;
    }
  }, [id, profile, templates.length, limits.premium_templates, isPlus]);

  const ensureLetterCreated = async (implicit = false): Promise<string> => {
    if (!profile) throw new Error('Not authenticated');
    if (letterId) return letterId;

    const created = await api.createLetter(profile.id, {
      title: title || 'Surat Tanpa Judul',
      recipient_name: recipientName,
      content,
      template_id: templateId,
      music_track_id: musicTrackId,
      design_config: getPersistableDesignConfig(),
    });
    createdImplicitlyRef.current = implicit;
    setLetterId(created.id);
    setLetterRecord(created);
    navigate(`/letters/${encodeUrlParam(created.id)}/edit`, { replace: true });
    return created.id;
  };

  const getPersistableDesignConfig = (): LetterDesignConfig => {
    if (!isPlus && legacyPlusConfigRef.current) {
      return {
        ...designConfig,
        ...legacyPlusConfigRef.current,
      };
    }
    if (!isPlus) {
      return {
        ...designConfig,
        signatureMode: 'typed',
        signatureDataUrl: null,
      };
    }
    return designConfig;
  };

  const handleSave = async (silent = false) => {
    if (!profile) return;
    if (!silent) {
      createdImplicitlyRef.current = false;
      setSaving(true);
      setEditorError(null);
    }
    try {
      const configToSave = getPersistableDesignConfig();
      if (!letterId) {
        await ensureLetterCreated();
      } else {
        const updated = await api.updateLetter(profile.id, letterId, {
          title: title || 'Surat Tanpa Judul',
          recipient_name: recipientName,
          content,
          template_id: templateId,
          music_track_id: musicTrackId,
          design_config: configToSave,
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
  }, [title, recipientName, content, designConfig, musicTrackId, templateId]);

  const maxPhotos = limits.max_photos_per_letter;
  const maxVoiceSeconds = limits.max_voice_seconds;
  const letterQuotaReached =
    !letterId && limits.max_letters >= 0 && userLetters.length >= limits.max_letters;

  const handleSelectTemplate = (tpl: (typeof templates)[number]) => {
    if (tpl.is_premium && !limits.premium_templates) {
      setEditorError(`Template "${tpl.name}" khusus untuk paket Dearly Plus.`);
      return;
    }
    setEditorError(null);
    setTemplateId(tpl.id);
    setDesignConfig((prev) => ({
      ...prev,
      ...tpl.design_config,
      dateLine: prev.dateLine || 'Jakarta, 9 Desember 2026',
      salutation: prev.salutation,
      closingLine: tpl.design_config.signature || prev.closingLine || 'Dengan seluruh rindu dan kasih,',
      signature:
        !prev.signature || prev.signature.endsWith(',')
          ? profile?.display_name || 'Samuel'
          : prev.signature,
      isPlusEdition: isPlus ? true : (legacyPlusConfigRef.current?.isPlusEdition ?? false),
      showStamp: isPlus ? true : (legacyPlusConfigRef.current?.showStamp ?? false),
      showCorners: isPlus ? true : (legacyPlusConfigRef.current?.showCorners ?? false),
      animationEffect: isPlus
        ? tpl.design_config.animationEffect
        : (legacyPlusConfigRef.current?.animationEffect ?? 'none'),
      postscript: isPlus ? prev.postscript : (legacyPlusConfigRef.current?.postscript ?? prev.postscript),
    }));
  };

  const maxStickers = isPlus ? 16 : 6;
  const activeStickers = designConfig.stickers ?? [];
  const selectedSticker = activeStickers.find((s) => s.id === selectedStickerId) ?? null;

  const handleAddSticker = (stickerId: string) => {
    if (activeStickers.length >= maxStickers) {
      setEditorError(
        isPlus
          ? `Maksimal ${maxStickers} stiker per surat.`
          : `Paket Free maksimal ${maxStickers} stiker per surat. Upgrade ke Dearly Plus untuk hingga 16 stiker.`
      );
      return;
    }
    setEditorError(null);
    // Stagger default sticker positions neatly around paper corners & margins
    const presets = [
      { x: 14, y: 18, rotation: -12 },
      { x: 86, y: 28, rotation: 10 },
      { x: 14, y: 78, rotation: 8 },
      { x: 84, y: 76, rotation: -10 },
      { x: 50, y: 14, rotation: 0 },
      { x: 86, y: 52, rotation: 14 },
    ];
    const slot = presets[activeStickers.length % presets.length];
    const next: LetterSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId,
      x: slot.x,
      y: slot.y,
      size: 56,
      rotation: slot.rotation,
    };
    setDesignConfig((prev) => ({
      ...prev,
      stickers: [...(prev.stickers ?? []), next],
    }));
    setSelectedStickerId(next.id);
  };

  const handleMoveSticker = (stickerInstanceId: string, x: number, y: number) => {
    setDesignConfig((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).map((s) =>
        s.id === stickerInstanceId ? { ...s, x, y } : s
      ),
    }));
  };

  const handleUpdateSelectedSticker = (patch: Partial<Pick<LetterSticker, 'size' | 'rotation'>>) => {
    if (!selectedStickerId) return;
    setDesignConfig((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).map((s) => {
        if (s.id !== selectedStickerId) return s;
        return {
          ...s,
          size:
            patch.size !== undefined ? Math.min(96, Math.max(28, patch.size)) : s.size,
          rotation:
            patch.rotation !== undefined
              ? Math.min(45, Math.max(-45, patch.rotation))
              : s.rotation,
        };
      }),
    }));
  };

  const handleRemoveSticker = (stickerInstanceId: string) => {
    setDesignConfig((prev) => ({
      ...prev,
      stickers: (prev.stickers ?? []).filter((s) => s.id !== stickerInstanceId),
    }));
    if (selectedStickerId === stickerInstanceId) {
      setSelectedStickerId(null);
    }
  };

  const handleFillSample = () => {
    const activeTpl = templates.find((x) => x.id === templateId);
    const sample = getOccasionSample(activeTpl?.category, i18n.language === 'en');
    if (designConfig.format === 'scrapbook') {
      setTitle('Recap Momen Terbaik Kita');
      setRecipientName('Madeline');
      setContent(
        '<p>Kumpulan potret kecil, tawa spontan, dan cerita singkat dari hari-hari terbaik yang pernah kita lewati bersama.</p>'
      );
      setDesignConfig((prev) => ({
        ...prev,
        dateLine: prev.dateLine || 'Jakarta, 9 Desember 2026',
        scrapbookSubtitle: 'Year in Review · Samuel & Madeline',
        salutation: 'Untuk Madeline, simpanan momen favoritku,',
        closingLine: 'Terima kasih untuk setiap detiknya,',
        signature: 'Samuel',
        postscript: isPlus
          ? 'P.S. Klik setiap foto Polaroid untuk membaca cerita & mendengar suaranya.'
          : (legacyPlusConfigRef.current?.postscript ?? ''),
      }));
      return;
    }
    setTitle(sample.title);
    setRecipientName(sample.recipientName);
    setContent(sample.paragraphs.map((p) => `<p>${p}</p>`).join(''));
    setDesignConfig((prev) => ({
      ...prev,
      dateLine: prev.dateLine || 'Jakarta, 9 Desember 2026',
      salutation: sample.salutation,
      closingLine: sample.closingLine,
      signature: sample.signature,
      postscript: isPlus
        ? sample.postscript
        : (legacyPlusConfigRef.current?.postscript ?? ''),
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0 || !profile) return;
    setMediaError(null);

    const existingPhotosCount = media.filter((m) => m.media_type === 'image').length;
    const remaining = maxPhotos - existingPhotosCount;
    if (remaining <= 0) {
      setMediaError(`Batas foto paket Anda saat ini maksimal ${maxPhotos} foto per karya.`);
      e.target.value = '';
      return;
    }

    const toUpload = files.slice(0, remaining);
    if (files.length > remaining) {
      setMediaError(
        `Hanya ${remaining} foto pertama yang diunggah karena batas paket (${maxPhotos} foto).`
      );
    }

    try {
      const activeId = await ensureLetterCreated(true);
      for (const file of toUpload) {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
          setMediaError('Format gambar harus JPG, PNG, WebP, atau GIF.');
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setMediaError('Ukuran tiap foto maksimal 10 MB.');
          continue;
        }
        const uploaded = await api.uploadLetterMedia(profile.id, activeId, 'image', file, file.name);
        setMedia((prev) => [...prev, uploaded]);
      }
    } catch (err) {
      setMediaError((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleVoiceUpload = async (blob: Blob, filename: string, duration: number) => {
    if (!profile) return;
    setMediaError(null);
    try {
      const activeId = await ensureLetterCreated(true);
      const uploaded = await api.uploadLetterMedia(
        profile.id,
        activeId,
        'voice',
        blob,
        filename,
        duration
      );
      setMedia((prev) => [...prev, uploaded]);
    } catch (err) {
      setMediaError((err as Error).message);
    }
  };

  const handleMomentVoiceUpload = async (
    photoId: string,
    blob: Blob,
    filename: string,
    duration: number
  ) => {
    if (!profile) return;
    setMediaError(null);
    try {
      const activeId = await ensureLetterCreated(true);
      const prevVoiceId = designConfig.photoVoiceIds?.[photoId];
      if (prevVoiceId) {
        const oldVoice = media.find((m) => m.id === prevVoiceId);
        if (oldVoice) {
          await api.removeLetterMedia(oldVoice).catch(() => {});
        }
      }
      const uploaded = await api.uploadLetterMedia(
        profile.id,
        activeId,
        'voice',
        blob,
        filename,
        duration
      );
      setMedia((prev) => [
        ...prev.filter((m) => m.id !== prevVoiceId),
        uploaded,
      ]);
      setDesignConfig((prev) => ({
        ...prev,
        photoVoiceIds: {
          ...(prev.photoVoiceIds ?? {}),
          [photoId]: uploaded.id,
        },
      }));
    } catch (err) {
      setMediaError((err as Error).message);
    }
  };

  const handleRemoveMomentVoice = async (photoId: string, voice: LetterMedia) => {
    await api.removeLetterMedia(voice);
    setMedia((prev) => prev.filter((m) => m.id !== voice.id));
    setDesignConfig((prev) => {
      const nextVoices = { ...(prev.photoVoiceIds ?? {}) };
      delete nextVoices[photoId];
      return { ...prev, photoVoiceIds: nextVoices };
    });
  };

  const handleDeleteMedia = async (item: LetterMedia) => {
    await api.removeLetterMedia(item);
    const linkedVoiceId =
      item.media_type === 'image' ? designConfig.photoVoiceIds?.[item.id] : undefined;
    const linkedVoice = linkedVoiceId ? media.find((m) => m.id === linkedVoiceId) : undefined;
    if (linkedVoice) {
      await api.removeLetterMedia(linkedVoice).catch(() => {});
    }
    setMedia((prev) =>
      prev.filter((m) => m.id !== item.id && m.id !== linkedVoiceId)
    );
    if (item.media_type === 'image') {
      setDesignConfig((prev) => {
        const photoCaptions = { ...(prev.photoCaptions ?? {}) };
        const photoDates = { ...(prev.photoDates ?? {}) };
        const photoStories = { ...(prev.photoStories ?? {}) };
        const photoVoiceIds = { ...(prev.photoVoiceIds ?? {}) };
        delete photoCaptions[item.id];
        delete photoDates[item.id];
        delete photoStories[item.id];
        delete photoVoiceIds[item.id];
        return { ...prev, photoCaptions, photoDates, photoStories, photoVoiceIds };
      });
    } else {
      setDesignConfig((prev) => {
        const photoVoiceIds = { ...(prev.photoVoiceIds ?? {}) };
        for (const [pId, vId] of Object.entries(photoVoiceIds)) {
          if (vId === item.id) delete photoVoiceIds[pId];
        }
        return { ...prev, photoVoiceIds };
      });
    }
  };

  const handlePublish = async () => {
    if (!profile) return;
    if (designConfig.lockMode === 'riddle') {
      if (!designConfig.riddleQuestion?.trim()) {
        setEditorError('Tuliskan pertanyaan kenangan terlebih dahulu.');
        return;
      }
      if (!linkPassword.trim() && !letterRecord?.has_password) {
        setEditorError('Tuliskan jawaban untuk pertanyaan kenangan tersebut.');
        return;
      }
    }
    setPublishing(true);
    try {
      createdImplicitlyRef.current = false;
      const activeId = await ensureLetterCreated();
      await api.updateLetter(profile.id, activeId, {
        title: title || 'Surat Tanpa Judul',
        recipient_name: recipientName,
        content,
        template_id: templateId,
        music_track_id: musicTrackId,
        design_config: getPersistableDesignConfig(),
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
      setEditorError((err as Error).message);
    } finally {
      setPublishing(false);
    }
  };

  const stopAudioPreview = () => {
    synthRef.current?.stop();
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current = null;
    }
    setPlayingTrackId(null);
  };

  const toggleTrackPreview = async (trackId: string, storagePath: string) => {
    if (playingTrackId === trackId) {
      stopAudioPreview();
      return;
    }
    stopAudioPreview();
    if (storagePath.startsWith('builtin/')) {
      if (!synthRef.current) synthRef.current = new AmbientSynthPlayer();
      synthRef.current.start(storagePath, designConfig.musicVolume ?? 0.45);
      setPlayingTrackId(trackId);
      return;
    }
    try {
      const url = await api.getMusicPreviewUrl(storagePath);
      if (!url) return;
      const audio = new Audio(url);
      audio.volume = designConfig.musicVolume ?? 0.45;
      audio.onended = () => setPlayingTrackId(null);
      audioPreviewRef.current = audio;
      await audio.play();
      setPlayingTrackId(trackId);
    } catch (err) {
      setMediaError((err as Error).message);
    }
  };

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stopCleanupTimers = () => {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    synthRef.current?.stop();
    audioPreviewRef.current?.pause();
    setPlayingTrackId(null);
  };

  const handleDeleteCurrentLetter = async () => {
    if (!profile || !letterId) return;
    const msg =
      lang === 'en'
        ? 'Delete this item permanently? Uploaded photos and audio will also be removed.'
        : 'Hapus surat ini secara permanen? Foto dan pesan suara di dalamnya juga akan dihapus.';
    if (!window.confirm(msg)) return;

    stopCleanupTimers();
    setDeletingLetter(true);
    try {
      await api.deleteLetter(profile.id, letterId);
      await queryClient.invalidateQueries({ queryKey: ['letters', profile.id] });
      await queryClient.invalidateQueries({ queryKey: ['favorites', profile.id] });
      showToast(
        lang === 'en' ? 'Letter deleted permanently.' : 'Surat berhasil dihapus.',
        'info'
      );
      navigate('/letters', { replace: true });
    } catch (err) {
      setEditorError((err as Error).message);
      setDeletingLetter(false);
    }
  };

  const handleCancel = async () => {
    if (
      letterId &&
      createdImplicitlyRef.current &&
      letterRecord?.status === 'draft' &&
      profile
    ) {
      const discardMsg =
        lang === 'en'
          ? 'Cancel and delete this unfinished item so it will not be saved as a draft?'
          : 'Batalkan penulisan dan hapus surat ini agar tidak tersimpan sebagai draft?';
      if (!window.confirm(discardMsg)) return;
      stopCleanupTimers();
      setDeletingLetter(true);
      try {
        await api.deleteLetter(profile.id, letterId);
        await queryClient.invalidateQueries({ queryKey: ['letters', profile.id] });
        showToast(
          lang === 'en'
            ? 'Unfinished draft discarded.'
            : 'Surat yang tidak jadi dibuat telah dihapus.',
          'info'
        );
        navigate('/letters', { replace: true });
      } catch (err) {
        setEditorError((err as Error).message);
        setDeletingLetter(false);
      }
      return;
    }

    const hasUnsavedInput =
      !letterId &&
      (title.trim().length > 0 || recipientName.trim().length > 0 || stripHtml(content).length > 0);
    if (hasUnsavedInput && !window.confirm(t('editor.confirmCancel'))) {
      return;
    }
    stopCleanupTimers();
    navigate('/letters');
  };

  const activeTemplate = templates.find((tpl) => tpl.id === templateId) ?? null;
  const selectedTrack = musicTracks.find((m) => m.id === musicTrackId) ?? null;
  const photos = media.filter((m) => m.media_type === 'image');
  const voices = media.filter((m) => m.media_type === 'voice' || m.media_type === 'audio');
  const isScrapbook = designConfig.format === 'scrapbook';
  const linkedVoiceIdSet = new Set(Object.values(designConfig.photoVoiceIds ?? {}));
  const generalVoices = voices.filter((v) => !linkedVoiceIdSet.has(v.id));
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const cleanPreviewHtml = useMemo(() => sanitizeLetterHtml(content), [content]);

  const isClassicFont =
    designConfig.fontFamily === 'Cormorant Garamond' ||
    designConfig.fontFamily === 'Playfair Display' ||
    designConfig.fontFamily === 'Lora';

  const isMidnightPaper = designConfig.paperStyle === 'paper-midnight';
  const isLuxuryPreview = Boolean(isPlus || designConfig.isPlusEdition);
  const previewFontSizeClass =
    designConfig.fontSize === 'sm'
      ? 'text-sm sm:text-base'
      : designConfig.fontSize === 'lg'
        ? 'text-lg sm:text-xl'
        : 'text-base sm:text-lg';

  const renderPhotoMomentsEditor = () => (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-[#261B1E]">
            {isScrapbook
              ? `Momen Foto Polaroid (${photos.length}/${maxPhotos})`
              : `${t('editor.photos')} (${photos.length}/${maxPhotos})`}
          </span>
          {isScrapbook && !isPlus && (
            <p className="text-[11px] text-[#6E5D60]">
              Paket Free maks {maxPhotos} foto ·{' '}
              <Link to="/pricing" className="font-semibold text-[#8B2E46] underline">
                Upgrade Dearly Plus untuk 6–12 foto Polaroid
              </Link>
            </p>
          )}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F5DFE5]/60 px-3 py-1.5 font-semibold text-[#7A2840] hover:bg-[#F5DFE5]">
          <ImagePlus className="h-3.5 w-3.5" />
          {isScrapbook ? 'Tambah Foto (Bisa Banyak)' : t('editor.uploadPhoto')}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </label>
      </div>

      {photos.length === 0 && isScrapbook && (
        <div className="rounded-xl border border-dashed border-[#D8C9B8] bg-[#FAF6F0]/60 p-4 text-center text-[11px] text-[#6E5D60]">
          Unggah foto kenangan (disarankan 6–12 foto untuk Dearly Plus), lalu isi caption tulisan tangan, tanggal, cerita singkat, &amp; voice note tiap momen.
        </div>
      )}

      {photos.length > 0 && (
        <div
          className={
            isScrapbook ? 'space-y-3' : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
          }
        >
          {photos.map((p, idx) => {
            const linkedVoiceId = designConfig.photoVoiceIds?.[p.id];
            const momentVoice = linkedVoiceId
              ? voices.find((v) => v.id === linkedVoiceId)
              : undefined;

            return (
              <div
                key={p.id}
                className="overflow-hidden rounded-xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-2.5"
              >
                <div className="flex gap-3">
                  <div className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#EAE0D2]">
                    {p.signedUrl && (
                      <img
                        src={p.signedUrl}
                        alt={p.original_filename}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute left-1 top-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteMedia(p)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-rose-600"
                      title="Hapus foto"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={designConfig.photoCaptions?.[p.id] ?? ''}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          photoCaptions: {
                            ...(prev.photoCaptions ?? {}),
                            [p.id]: e.target.value,
                          },
                        }))
                      }
                      placeholder="Caption tulisan tangan (mis. Pagi di Canggu)..."
                      className="w-full rounded-lg border border-[#DFD4C7] bg-white px-2.5 py-1.5 text-[11px] text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                    />

                    {isScrapbook && (
                      <>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#8C7A7D]" />
                          <input
                            type="text"
                            maxLength={50}
                            value={designConfig.photoDates?.[p.id] ?? ''}
                            onChange={(e) =>
                              setDesignConfig((prev) => ({
                                ...prev,
                                photoDates: {
                                  ...(prev.photoDates ?? {}),
                                  [p.id]: e.target.value,
                                },
                              }))
                            }
                            placeholder="Tanggal / lokasi (mis. 14 Mei 2026 · Bali)"
                            className="w-full rounded-lg border border-[#DFD4C7] bg-white py-1.5 pl-7 pr-2.5 text-[11px] text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                          />
                        </div>
                        <textarea
                          rows={2}
                          maxLength={220}
                          value={designConfig.photoStories?.[p.id] ?? ''}
                          onChange={(e) =>
                            setDesignConfig((prev) => ({
                              ...prev,
                              photoStories: {
                                ...(prev.photoStories ?? {}),
                                [p.id]: e.target.value,
                              },
                            }))
                          }
                          placeholder="Cerita singkat 1–2 kalimat untuk momen ini (opsional)..."
                          className="w-full resize-none rounded-lg border border-[#DFD4C7] bg-white px-2.5 py-1.5 text-[11px] text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                        />
                      </>
                    )}
                  </div>
                </div>

                {isScrapbook && (
                  <div className="mt-2.5 border-t border-[#EAE0D2] pt-2">
                    {momentVoice ? (
                      <div className="flex items-center gap-2 rounded-lg bg-white p-1.5">
                        {momentVoice.signedUrl && (
                          <audio controls src={momentVoice.signedUrl} className="h-7 flex-1" />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveMomentVoice(p.id, momentVoice)}
                          className="rounded-full p-1 text-rose-600 hover:bg-rose-50"
                          title="Hapus suara momen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <VoiceRecorder
                        compact
                        maxSeconds={maxVoiceSeconds}
                        recordLabel="Rekam Voice Note Momen Ini"
                        onRecorded={(blob, fname, dur) =>
                          handleMomentVoiceUpload(p.id, blob, fname, dur)
                        }
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#FAF7F2]">
      {/* Sub-header Bar matching Stitch */}
      <div className="border-b border-[#EAE0D2] bg-[#FFFDF9]/95 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#261B1E] transition hover:border-[#7A2840] hover:text-[#7A2840]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('editor.cancel')}
            </button>

            <h1 className="font-['Fraunces'] text-lg font-semibold text-[#261B1E] sm:text-xl">
              {isScrapbook
                ? letterId
                  ? 'Edit Scrapbook Polaroid'
                  : 'Album Polaroid Bercerita'
                : letterId
                  ? t('editor.editTitle')
                  : 'Editor Surat Cinta'}
            </h1>

            <div className="inline-flex rounded-full border border-[#DFD4C7] bg-[#FAF7F2] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  setDesignConfig((prev) => ({ ...prev, format: 'letter' }))
                }
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                  !isScrapbook
                    ? 'bg-[#7A2840] text-white shadow-2xs'
                    : 'text-[#5A4A4E] hover:text-[#261B1E]'
                }`}
              >
                <Mail className="h-3 w-3" />
                Surat Teks
              </button>
              <button
                type="button"
                onClick={() =>
                  setDesignConfig((prev) => ({
                    ...prev,
                    format: 'scrapbook',
                    scrapbookLayout: prev.scrapbookLayout ?? 'board',
                    scrapbookSubtitle:
                      prev.scrapbookSubtitle || 'Recap Momen & Kenangan Bersama',
                  }))
                }
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                  isScrapbook
                    ? 'bg-[#7A2840] text-white shadow-2xs'
                    : 'text-[#5A4A4E] hover:text-[#261B1E]'
                }`}
              >
                <Camera className="h-3 w-3" />
                Scrapbook Polaroid
              </button>
            </div>

            {activeTemplate && (
              <span className="rounded-full border border-[#DFD4C7] bg-[#FAF7F2] px-3 py-0.5 text-[11px] font-medium text-[#5A4A4E]">
                {activeTemplate.name}
              </span>
            )}

            {letterRecord && <StatusBadge status={letterRecord.status} />}
            {savedLabel && <span className="text-xs text-[#526254]">{savedLabel}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFillSample}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#261B1E] transition hover:border-[#7A2840]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C59B48]" />
              Isi Contoh
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving || deletingLetter}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C7] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#261B1E] transition hover:border-[#7A2840] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? t('editor.saving') : t('editor.saveDraft')}
            </button>

            {letterId && (
              <button
                type="button"
                onClick={handleDeleteCurrentLetter}
                disabled={deletingLetter || saving}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                title={t('letters.delete')}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deletingLetter
                  ? lang === 'en'
                    ? 'Deleting...'
                    : 'Menghapus...'
                  : t('letters.delete')}
              </button>
            )}

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#7A2840]/35 bg-[#F5DFE5]/50 px-3.5 py-1.5 text-xs font-semibold text-[#7A2840] transition hover:bg-[#F5DFE5]"
            >
              <Eye className="h-3.5 w-3.5" />
              {t('editor.previewMode')}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('share')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7A2840] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#621E32]"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim Surat
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {letterQuotaReached && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-[#C59B48]" />
              <span>
                Kuota surat paket Free sudah penuh ({userLetters.length}/{limits.max_letters} surat).
                Tingkatkan ke Dearly Plus untuk surat tanpa batas.
              </span>
            </div>
            <Link
              to="/pricing"
              className="rounded-full bg-[#7A2840] px-4 py-1.5 text-xs font-semibold text-white"
            >
              Lihat Dearly Plus
            </Link>
          </div>
        )}

        {editorError && (
          <div className="mb-5 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            <span>{editorError}</span>
            <Link to="/pricing" className="font-semibold underline">
              Dearly Plus →
            </Link>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN: Theme & Compose Controls */}
          <div className="space-y-6 lg:col-span-5">
            {/* Card 1: Tema Amplop & Kertas */}
            <section className="rounded-2xl border border-[#EAE0D2] bg-[#FFFDF9] p-6 shadow-xs">
              <h2 className="font-['Fraunces'] text-lg font-semibold text-[#261B1E]">
                Tema Amplop &amp; Kertas
              </h2>
              <p className="mt-1 text-xs text-[#6E5D60]">
                Pilih suasana surat yang paling sesuai dengan ceritamu.
              </p>

              {/* Template Theme Pills */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {templates.map((tpl) => {
                  const selected = templateId === tpl.id;
                  const locked = tpl.is_premium && !limits.premium_templates;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                        selected
                          ? 'border-[#7A2840] bg-[#F5DFE5]/40 text-[#261B1E] ring-1 ring-[#7A2840]'
                          : 'border-[#DFD4C7] bg-white text-[#5A4A4E] hover:border-[#7A2840]/50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: tpl.design_config.envelopeColor }}
                        />
                        <span className="truncate">{tpl.name}</span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          tpl.is_premium
                            ? 'bg-[#C59B48]/20 text-[#8C6821]'
                            : 'bg-stone-100 text-[#5C4B4E]'
                        }`}
                      >
                        {locked ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : tpl.is_premium ? (
                          <Crown className="h-2.5 w-2.5" />
                        ) : null}
                        {tpl.is_premium ? 'Premium' : 'Free'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Segel Lilin & Gaya Huruf */}
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#EAE0D2]/70 pt-4">
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#6E5D60]">
                    Segel Lilin
                  </p>
                  <div className="flex items-center gap-2">
                    {SEAL_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setDesignConfig((prev) => ({ ...prev, sealColor: hex }))
                        }
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          designConfig.sealColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-110 border-[#261B1E] ring-2 ring-[#7A2840]/25'
                            : 'border-white shadow-xs hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Warna segel ${hex}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={designConfig.sealColor}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, sealColor: e.target.value }))
                      }
                      className="h-7 w-7 cursor-pointer rounded-full border border-[#DFD4C7] bg-white p-0.5"
                      title="Pilih warna segel khusus"
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'mail', label: 'Amplop', icon: Mail },
                        { id: 'heart', label: 'Hati', icon: Heart },
                        { id: 'floral', label: 'Bunga', icon: Flower2 },
                        { id: 'star', label: 'Bintang', icon: Sparkles },
                        { id: 'monogram', label: 'Inisial', icon: null },
                      ] as Array<{ id: SealStyle; label: string; icon: typeof Mail | null }>
                    ).map((opt) => {
                      const active = (designConfig.sealStyle ?? 'mail') === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDesignConfig((prev) => ({
                              ...prev,
                              sealStyle: opt.id,
                              sealText:
                                opt.id === 'monogram' && !prev.sealText
                                  ? (profile?.display_name?.trim()[0] || 'D').toUpperCase()
                                  : prev.sealText,
                            }))
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-[#7A2840] bg-[#7A2840]/10 text-[#7A2840]'
                              : 'border-[#DFD4C7] bg-white text-[#5A4A4E] hover:border-[#7A2840]/40'
                          }`}
                        >
                          {Icon ? (
                            <Icon className="h-3 w-3" />
                          ) : (
                            <span className="font-serif text-xs font-bold">Aa</span>
                          )}
                          {opt.label}
                        </button>
                      );
                    })}
                    {designConfig.sealStyle === 'monogram' && (
                      <input
                        type="text"
                        maxLength={3}
                        value={designConfig.sealText ?? ''}
                        onChange={(e) =>
                          setDesignConfig((prev) => ({
                            ...prev,
                            sealText: e.target.value.toUpperCase().slice(0, 3),
                          }))
                        }
                        placeholder="M / S&A"
                        className="w-20 rounded-full border border-[#7A2840]/40 bg-white px-2.5 py-1 text-center font-serif text-xs font-bold uppercase text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#6E5D60]">
                    Gaya Huruf
                  </p>
                  <div className="inline-flex rounded-full border border-[#DFD4C7] bg-[#FAF7F2] p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          fontFamily: 'Cormorant Garamond',
                        }))
                      }
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                        isClassicFont
                          ? 'border border-[#7A2840] bg-white text-[#7A2840] shadow-xs'
                          : 'text-[#5A4A4E]'
                      }`}
                    >
                      Klasik
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          fontFamily: 'Plus Jakarta Sans',
                        }))
                      }
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                        !isClassicFont
                          ? 'border border-[#7A2840] bg-white text-[#7A2840] shadow-xs'
                          : 'text-[#5A4A4E]'
                      }`}
                    >
                      Modern
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Fine-tune Appearance */}
              <button
                type="button"
                onClick={() => setShowAdvancedStyle((v) => !v)}
                className="mt-4 text-[11px] font-semibold text-[#7A2840] hover:underline"
              >
                {showAdvancedStyle ? 'Sembunyikan opsi lanjutan' : 'Opsi tampilan lanjutan (font, kertas, animasi)'}
              </button>

              {showAdvancedStyle && (
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#EAE0D2]/70 pt-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#5A4A4E]">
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
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-2.5 py-1.5"
                    >
                      <option value="Cormorant Garamond">Cormorant Garamond</option>
                      <option value="Playfair Display">Playfair Display</option>
                      <option value="Lora">Lora</option>
                      <option value="Caveat">Caveat (Handwriting)</option>
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#5A4A4E]">
                      {t('editor.paperStyle')}
                    </label>
                    <select
                      value={designConfig.paperStyle}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          paperStyle: e.target.value as PaperStyle,
                        }))
                      }
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-2.5 py-1.5"
                    >
                      <option value="paper-cream">Ivory Cream</option>
                      <option value="paper-vintage">Warm Vintage</option>
                      <option value="paper-blush">Soft Blush</option>
                      <option value="paper-sage">Botanical Sage</option>
                      <option value="paper-midnight">Midnight</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#5A4A4E]">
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
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-2.5 py-1.5"
                    >
                      <option value="floral">Floral</option>
                      <option value="hearts">Hearts</option>
                      <option value="stars">Stars</option>
                      <option value="botanical">Botanical</option>
                      <option value="none">None</option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-semibold text-[#5A4A4E]">
                        {t('editor.animationEffect')}
                      </label>
                      {!isPlus && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#8C6821]">
                          <Crown className="h-2.5 w-2.5" /> Plus
                        </span>
                      )}
                    </div>
                    <select
                      disabled={!isPlus}
                      value={isPlus || legacyPlusLocked ? designConfig.animationEffect : 'none'}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({
                          ...prev,
                          animationEffect: e.target.value as AnimationEffect,
                        }))
                      }
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-2.5 py-1.5 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
                    >
                      <option value="petals">Floating Petals</option>
                      <option value="confetti">Gentle Confetti</option>
                      <option value="typewriter">Typewriter Effect</option>
                      <option value="none">None</option>
                    </select>
                  </div>

                  <label
                    className={`inline-flex items-center gap-2 font-medium ${
                      isPlus ? 'text-[#5A4A4E]' : 'text-[#9E8D90]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!isPlus}
                      checked={(isPlus || legacyPlusLocked) && designConfig.showStamp !== false}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, showStamp: e.target.checked }))
                      }
                    />
                    Perangko &amp; Cap Pos {!isPlus && '(Plus)'}
                  </label>

                  <label
                    className={`inline-flex items-center gap-2 font-medium ${
                      isPlus ? 'text-[#5A4A4E]' : 'text-[#9E8D90]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!isPlus}
                      checked={(isPlus || legacyPlusLocked) && designConfig.showCorners !== false}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, showCorners: e.target.checked }))
                      }
                    />
                    Ornamen Sudut Foil {!isPlus && '(Plus)'}
                  </label>
                  {legacyPlusLocked && (
                    <p className="sm:col-span-2 rounded-lg bg-[#FAF6F0] px-2.5 py-1.5 text-[11px] text-[#8C6821]">
                      Dekorasi Dearly Plus dari surat ini tetap dipertahankan (read-only). Perpanjang{' '}
                      <Link to="/pricing" className="font-semibold underline">
                        Dearly Plus
                      </Link>{' '}
                      jika ingin mengubahnya.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Card 1B: Stiker & Hiasan Tempel */}
            <section className="rounded-2xl border border-[#EAE0D2] bg-[#FFFDF9] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sticker className="h-4 w-4 text-[#7A2840]" />
                  <h2 className="font-['Fraunces'] text-base font-semibold text-[#261B1E]">
                    Stiker &amp; Hiasan Tempel
                  </h2>
                </div>
                <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5D60]">
                  {activeStickers.length}/{maxStickers} terpasang
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6E5D60]">
                Klik stiker untuk menempel, lalu geser langsung di pratinjau surat sebelah kanan.
              </p>

              {/* Mood filter pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'romantic', label: 'Romantis' },
                    { id: 'birthday', label: 'Ulang Tahun' },
                    { id: 'holiday', label: 'Hari Raya' },
                    { id: 'celebration', label: 'Perayaan' },
                  ] as Array<{ id: 'all' | StickerGroup; label: string }>
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setStickerFilter(g.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      stickerFilter === g.id
                        ? 'bg-[#7A2840] text-white'
                        : 'border border-[#DFD4C7] bg-white text-[#5A4A4E] hover:border-[#7A2840]/50'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {/* Sticker palette grid */}
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                {STICKER_CATALOG.filter(
                  (item) => stickerFilter === 'all' || item.group === stickerFilter
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddSticker(item.id)}
                    className="group flex flex-col items-center justify-center rounded-xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-2 transition hover:-translate-y-0.5 hover:border-[#7A2840] hover:bg-white"
                    title={`Tempel ${item.label}`}
                  >
                    <div className="h-9 w-9 transition-transform group-hover:scale-110">
                      <StickerGraphic stickerId={item.id} />
                    </div>
                    <span className="mt-1 truncate text-[10px] font-medium text-[#5A4A4E]">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Selected sticker controls */}
              {selectedSticker && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7A2840]/25 bg-[#FAF6F0] px-3 py-2 text-xs">
                  <span className="font-semibold text-[#7A2840]">
                    Stiker dipilih ({selectedSticker.size}px · {selectedSticker.rotation}°)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({ size: selectedSticker.size - 8 })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#261B1E] hover:border-[#7A2840]"
                      title="Perkecil"
                    >
                      <Minus className="h-3 w-3" /> Kecil
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({ size: selectedSticker.size + 8 })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#261B1E] hover:border-[#7A2840]"
                      title="Perbesar"
                    >
                      <Plus className="h-3 w-3" /> Besar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          rotation: selectedSticker.rotation - 10,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-2 py-1 text-[11px] font-semibold text-[#261B1E] hover:border-[#7A2840]"
                      title="Putar kiri"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          rotation: selectedSticker.rotation + 10,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-2 py-1 text-[11px] font-semibold text-[#261B1E] hover:border-[#7A2840]"
                      title="Putar kanan"
                    >
                      <RotateCw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSticker(selectedSticker.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3 w-3" /> Hapus
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Card 2: Rangkai Isi Surat + Media + Kirim */}
            <section className="rounded-2xl border border-[#EAE0D2] bg-[#FFFDF9] p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-['Fraunces'] text-lg font-semibold text-[#261B1E]">
                    Rangkai Isi Surat
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E5D60]">
                    Setiap perubahan langsung terlihat pada pratinjau surat di sebelah kanan.
                  </p>
                </div>
              </div>

              {/* Section Tabs */}
              <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-[#F5F0E8] p-1">
                {(
                  [
                    { id: 'compose', label: isScrapbook ? 'Susun Album' : 'Isi Surat' },
                    { id: 'media', label: isScrapbook ? 'Musik & Audio' : t('editor.mediaTab') },
                    { id: 'share', label: 'Kirim & Keamanan' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? 'bg-white text-[#7A2840] shadow-xs'
                        : 'text-[#5A4A4E] hover:text-[#261B1E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'compose' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#261B1E]">
                        {isScrapbook ? 'Judul Album / Recap' : t('editor.letterTitle')}
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={
                          isScrapbook ? 'Recap Liburan Kita 2026' : 'Untuk Sore yang...'
                        }
                        className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#261B1E]">
                        {t('editor.recipientName')}
                      </label>
                      <input
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Madeline"
                        className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                      />
                    </div>
                  </div>

                  {isScrapbook && (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block font-semibold text-[#261B1E]">
                          Periode / Subjudul Album
                        </label>
                        <input
                          type="text"
                          maxLength={70}
                          value={designConfig.scrapbookSubtitle ?? ''}
                          onChange={(e) =>
                            setDesignConfig((prev) => ({
                              ...prev,
                              scrapbookSubtitle: e.target.value,
                            }))
                          }
                          placeholder="mis. Year in Review · 2026"
                          className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-[#261B1E]">
                          Tata Letak Polaroid
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDesignConfig((prev) => ({ ...prev, scrapbookLayout: 'board' }))
                            }
                            className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition ${
                              (designConfig.scrapbookLayout ?? 'board') === 'board'
                                ? 'border-[#7A2840] bg-[#F5DFE5]/50 text-[#7A2840]'
                                : 'border-[#DFD4C7] bg-white text-[#5A4A4E]'
                            }`}
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            Papan
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDesignConfig((prev) => ({ ...prev, scrapbookLayout: 'timeline' }))
                            }
                            className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition ${
                              designConfig.scrapbookLayout === 'timeline'
                                ? 'border-[#7A2840] bg-[#F5DFE5]/50 text-[#7A2840]'
                                : 'border-[#DFD4C7] bg-white text-[#5A4A4E]'
                            }`}
                          >
                            <ListOrdered className="h-3.5 w-3.5" />
                            Timeline
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDesignConfig((prev) => ({ ...prev, scrapbookLayout: 'flipbook' }))
                            }
                            className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition ${
                              designConfig.scrapbookLayout === 'flipbook'
                                ? 'border-[#7A2840] bg-[#F5DFE5]/50 text-[#7A2840]'
                                : 'border-[#DFD4C7] bg-white text-[#5A4A4E]'
                            }`}
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Buku 3D
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block font-semibold text-[#261B1E]">
                      Kota &amp; Tanggal
                    </label>
                    <input
                      type="text"
                      value={designConfig.dateLine ?? ''}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, dateLine: e.target.value }))
                      }
                      placeholder="Jakarta, 9 Desember 2026"
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#261B1E]">
                      Salam Pembuka
                    </label>
                    <input
                      type="text"
                      value={designConfig.salutation ?? ''}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, salutation: e.target.value }))
                      }
                      placeholder="Untuk Madeline, di setiap senja yang kita lalui,"
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                    />
                  </div>

                  {isScrapbook ? (
                    <>
                      <div>
                        <label className="mb-1 block font-semibold text-[#261B1E]">
                          Pengantar Singkat Album (Opsional)
                        </label>
                        <textarea
                          rows={2}
                          value={stripHtml(content)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setContent(val.trim() ? `<p>${val.replace(/\n/g, '<br/>')}</p>` : '<p></p>');
                          }}
                          placeholder="1–2 kalimat pembuka untuk menemani koleksi foto Polaroid (tidak perlu menulis surat panjang)..."
                          className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                        />
                      </div>

                      {mediaError && (
                        <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-rose-700">
                          <span>{mediaError}</span>
                          <Link to="/pricing" className="font-semibold underline">
                            Dearly Plus
                          </Link>
                        </div>
                      )}

                      <div className="border-t border-[#EAE0D2] pt-3">
                        {renderPhotoMomentsEditor()}
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="mb-1 block font-semibold text-[#261B1E]">Isi Surat</label>
                      <RichTextEditor
                        value={content}
                        onChange={setContent}
                        placeholder={t('editor.contentPlaceholder')}
                        fontFamily={designConfig.fontFamily}
                        textColor={designConfig.textColor}
                        paperStyle="paper-cream"
                      />
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#261B1E]">
                        Kalimat Penutup
                      </label>
                      <input
                        type="text"
                        value={designConfig.closingLine ?? ''}
                        onChange={(e) =>
                          setDesignConfig((prev) => ({ ...prev, closingLine: e.target.value }))
                        }
                        placeholder="Dengan seluruh rindu dan kasih,"
                        className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <label className="font-semibold text-[#261B1E]">
                            Tanda Tangan / Nama Pengirim
                          </label>
                          {!isPlus && (
                            <Link
                              to="/pricing"
                              className="inline-flex items-center gap-0.5 rounded-full bg-[#C59B48]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8C6821] hover:underline"
                            >
                              <Crown className="h-2.5 w-2.5" />
                              Dearly Plus
                            </Link>
                          )}
                        </div>
                        <div className="inline-flex rounded-full border border-[#DFD4C7] bg-[#FAF7F2] p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setDesignConfig((prev) => ({ ...prev, signatureMode: 'typed' }))
                            }
                            className={`rounded-full px-3 py-0.5 font-semibold transition ${
                              (designConfig.signatureMode ?? 'typed') === 'typed' ||
                              (!isPlus && !legacyPlusLocked)
                                ? 'bg-[#7A2840] text-white'
                                : 'text-[#5A4A4E]'
                            }`}
                          >
                            Ketik Nama
                          </button>
                          <button
                            type="button"
                            disabled={!isPlus}
                            onClick={() =>
                              setDesignConfig((prev) => ({ ...prev, signatureMode: 'drawn' }))
                            }
                            title={
                              isPlus
                                ? 'Gambar tanda tangan tanganmu'
                                : 'Gambar TTD tersedia di paket Dearly Plus'
                            }
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                              (isPlus || legacyPlusLocked) && designConfig.signatureMode === 'drawn'
                                ? 'bg-[#7A2840] text-white'
                                : 'text-[#5A4A4E]'
                            }`}
                          >
                            {!isPlus ? (
                              <Crown className="h-2.5 w-2.5 text-[#C59B48]" />
                            ) : (
                              <Pencil className="h-2.5 w-2.5" />
                            )}
                            Gambar TTD
                          </button>
                        </div>
                      </div>

                      {(isPlus || legacyPlusLocked) && designConfig.signatureMode === 'drawn' ? (
                        <div className="space-y-2">
                          {isPlus ? (
                            <SignaturePad
                              value={designConfig.signatureDataUrl}
                              onChange={(dataUrl) =>
                                setDesignConfig((prev) => ({
                                  ...prev,
                                  signatureMode: 'drawn',
                                  signatureDataUrl: dataUrl,
                                }))
                              }
                            />
                          ) : (
                            <div className="rounded-xl border border-[#DFD4C7] bg-stone-50 p-3 text-center">
                              {designConfig.signatureDataUrl && (
                                <img
                                  src={designConfig.signatureDataUrl}
                                  alt="Tanda tangan tersimpan"
                                  className="mx-auto h-20 w-auto object-contain opacity-90"
                                />
                              )}
                              <p className="mt-1.5 text-[11px] text-[#8C6821]">
                                Tanda tangan gambar bawaan dipertahankan (read-only). Perpanjang{' '}
                                <Link to="/pricing" className="font-semibold underline">
                                  Dearly Plus
                                </Link>{' '}
                                untuk menggantinya.
                              </p>
                            </div>
                          )}
                          <input
                            type="text"
                            value={designConfig.signature}
                            onChange={(e) =>
                              setDesignConfig((prev) => ({ ...prev, signature: e.target.value }))
                            }
                            placeholder="Nama pengirim di bawah tanda tangan (opsional)"
                            className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-1.5 text-xs focus:border-[#7A2840] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={designConfig.signature}
                          onChange={(e) =>
                            setDesignConfig((prev) => ({ ...prev, signature: e.target.value }))
                          }
                          placeholder={profile?.display_name || 'Nama pengirim'}
                          className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 font-['Caveat'] text-base focus:border-[#7A2840] focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-semibold text-[#261B1E]">
                        Catatan Tambahan (P.S.)
                      </label>
                      {!isPlus && (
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
                      type="text"
                      disabled={!isPlus}
                      value={isPlus || legacyPlusLocked ? (designConfig.postscript ?? '') : ''}
                      onChange={(e) =>
                        setDesignConfig((prev) => ({ ...prev, postscript: e.target.value }))
                      }
                      placeholder={
                        isPlus
                          ? 'P.S. Jangan lupa putar melodi pengiringnya ya.'
                          : legacyPlusLocked
                            ? 'Catatan P.S. bawaan dipertahankan (read-only)'
                            : 'Tersedia di paket Dearly Plus'
                      }
                      className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2 text-xs focus:border-[#7A2840] focus:outline-none disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'media' && (
                <div className="space-y-5 text-xs">
                  {mediaError && (
                    <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-rose-700">
                      <span>{mediaError}</span>
                      <Link to="/pricing" className="font-semibold underline">
                        Dearly Plus
                      </Link>
                    </div>
                  )}

                  {/* Photos */}
                  {isScrapbook ? (
                    <div className="rounded-xl border border-[#E5D7C6] bg-[#FAF6F0]/70 p-3 text-[#5C4B4E]">
                      <p>
                        Foto Polaroid, caption, tanggal, cerita, dan voice note per momen dikelola langsung di tab{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('compose')}
                          className="font-semibold text-[#8B2E46] underline"
                        >
                          Susun Album
                        </button>
                        . Di tab ini Anda dapat memilih lagu latar atau pesan suara pengantar tambahan.
                      </p>
                    </div>
                  ) : (
                    renderPhotoMomentsEditor()
                  )}

                  {/* Background Music */}
                  <div className="border-t border-[#EAE0D2] pt-4">
                    <label className="mb-2 block font-semibold text-[#261B1E]">
                      {t('editor.music')}
                    </label>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          stopAudioPreview();
                          setMusicTrackId(null);
                        }}
                        className={`w-full rounded-xl border px-3 py-2 text-left ${
                          musicTrackId === null
                            ? 'border-[#7A2840] bg-[#FAF7F2] font-semibold'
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
                                ? 'border-[#7A2840] bg-[#FAF7F2]'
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
                                <p className="font-semibold text-[#261B1E]">{trk.title}</p>
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                    trk.is_premium
                                      ? 'bg-[#C59B48]/20 text-[#8C6821]'
                                      : 'bg-stone-100 text-[#5C4B4E]'
                                  }`}
                                >
                                  {trk.is_premium && <Crown className="h-2.5 w-2.5" />}
                                  {trk.is_premium ? 'Premium' : 'Free'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#6E5D60]">{trk.artist}</p>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTrackPreview(trk.id, trk.storage_path)}
                              className="ml-2 rounded-full bg-white p-1.5 text-[#7A2840] shadow-xs"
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
                    <p className="mb-2 font-semibold text-[#261B1E]">
                      {isScrapbook ? 'Pesan Suara Tambahan (Opsional)' : t('editor.voiceNote')}
                    </p>
                    <VoiceRecorder maxSeconds={maxVoiceSeconds} onRecorded={handleVoiceUpload} />
                    {generalVoices.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {generalVoices.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center gap-2 rounded-xl border border-[#EAE0D2] bg-[#FAF7F2] p-2"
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
                  {/* Lock Mode: None / Password / Memory Riddle */}
                  <div className="rounded-2xl border border-[#EAE0D2] bg-[#FAF7F2]/60 p-3.5">
                    <label className="mb-2 block font-semibold text-[#261B1E]">
                      Kunci Pembuka Amplop
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'none', label: 'Tanpa Kunci' },
                          { id: 'password', label: 'Password' },
                          { id: 'riddle', label: 'Kuis Kenangan' },
                        ] as const
                      ).map((opt) => {
                        const currentMode =
                          designConfig.lockMode === 'riddle'
                            ? 'riddle'
                            : linkPassword || designConfig.lockMode === 'password'
                              ? 'password'
                              : 'none';
                        const active = currentMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (opt.id === 'none') {
                                setLinkPassword('');
                                setDesignConfig((prev) => ({
                                  ...prev,
                                  lockMode: undefined,
                                }));
                              } else {
                                setDesignConfig((prev) => ({
                                  ...prev,
                                  lockMode: opt.id,
                                }));
                              }
                            }}
                            className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                              active
                                ? 'border-[#7A2840] bg-[#7A2840] text-white shadow-xs'
                                : 'border-[#DFD4C7] bg-white text-[#5A4A4E] hover:border-[#7A2840]/50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {designConfig.lockMode === 'riddle' ? (
                      <div className="mt-3 space-y-2.5">
                        <div>
                          <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#5A4A4E]">
                            <HelpCircle className="h-3 w-3 text-[#7A2840]" />
                            Pertanyaan Kenangan
                          </label>
                          <input
                            type="text"
                            maxLength={140}
                            value={designConfig.riddleQuestion ?? ''}
                            onChange={(e) =>
                              setDesignConfig((prev) => ({
                                ...prev,
                                riddleQuestion: e.target.value,
                              }))
                            }
                            placeholder="Misal: Di kafe mana pertama kali kita ketemu?"
                            className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#5A4A4E]">
                            Jawaban Benar <span className="font-normal text-[#8C7A7D]">(huruf besar/kecil bebas)</span>
                          </label>
                          <input
                            type="text"
                            value={linkPassword}
                            onChange={(e) => setLinkPassword(e.target.value)}
                            placeholder="Misal: Kopi Tuku"
                            className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#5A4A4E]">
                            Petunjuk / Hint <span className="font-normal text-[#8C7A7D]">(opsional)</span>
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={designConfig.riddleHint ?? ''}
                            onChange={(e) =>
                              setDesignConfig((prev) => ({
                                ...prev,
                                riddleHint: e.target.value,
                              }))
                            }
                            placeholder="Misal: Dekat stasiun MRT Blok M..."
                            className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2"
                          />
                        </div>
                      </div>
                    ) : (linkPassword || designConfig.lockMode === 'password') ? (
                      <div className="mt-3">
                        <label className="mb-1 block text-[11px] font-semibold text-[#5A4A4E]">
                          {t('editor.linkPassword')}
                        </label>
                        <input
                          type="password"
                          value={linkPassword}
                          onChange={(e) => setLinkPassword(e.target.value)}
                          placeholder="Masukkan password pembuka surat"
                          className="w-full rounded-xl border border-[#DFD4C7] bg-white px-3 py-2"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#261B1E]">
                      {t('editor.expiresAt')}
                    </label>
                    <ModernDateTimePicker
                      value={expiresAt}
                      onChange={setExpiresAt}
                      placeholder={
                        i18n.language === 'en'
                          ? 'No expiry (always active)'
                          : 'Tanpa batas waktu (aktif terus)'
                      }
                      presets={EXPIRY_PRESETS}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#261B1E]">
                      {t('editor.maxViews')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxViews}
                      onChange={(e) => setMaxViews(e.target.value)}
                      placeholder="Contoh: 5"
                      className="w-full rounded-xl border border-[#DFD4C7] px-3 py-2"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-semibold text-[#261B1E]">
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
                    <ModernDateTimePicker
                      disabled={!limits.scheduled_send}
                      value={limits.scheduled_send ? scheduledAt : ''}
                      onChange={setScheduledAt}
                      placeholder={
                        i18n.language === 'en'
                          ? 'Publish immediately (or pick schedule)'
                          : 'Terbitkan langsung (atau pilih jadwal)'
                      }
                      presets={SCHEDULE_PRESETS}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handlePublish}
                    className="w-full rounded-full bg-[#7A2840] py-2.5 text-xs font-semibold text-white hover:bg-[#621E32] disabled:opacity-60"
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
                          className="inline-flex items-center gap-1 rounded-lg bg-[#526254] px-3 py-1.5 font-semibold text-white"
                        >
                          {copied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copied ? t('editor.copied') : t('editor.copyLink')}
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Ada surat digital untukmu di Dearly: ${shareUrl}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-[#25D366] px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          {t('editor.shareWhatsApp')}
                        </a>
                        <a
                          href={`https://t.me/share/url?url=${encodeURIComponent(
                            shareUrl
                          )}&text=${encodeURIComponent('Ada surat digital untukmu di Dearly')}`}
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
                          className="rounded-full border border-[#526254] px-3 py-1 text-[11px] font-semibold text-[#526254]"
                        >
                          {t('letters.preview')}
                        </a>
                        <button
                          type="button"
                          onClick={() => setQrModalOpen(true)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#8B2E46]/40 bg-white px-3 py-1 text-[11px] font-semibold text-[#8B2E46] hover:border-[#8B2E46]"
                        >
                          <QrCode className="h-3 w-3" />
                          QR Code
                        </button>
                      </div>
                    </div>
                  )}

                  {events.length > 0 && (
                    <div className="border-t border-[#EAE0D2] pt-3">
                      <p className="mb-2 font-semibold text-[#5A4A4E]">Activity Log</p>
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
            </section>
          </div>

          {/* RIGHT COLUMN: Live Interactive Stationery Preview */}
          <div className="lg:sticky lg:top-20 lg:col-span-7">
            <div
              className="rounded-3xl border border-black/5 p-5 shadow-sm transition-colors duration-300 sm:p-8 md:p-10"
              style={{
                backgroundColor: designConfig.envelopeColor,
                backgroundImage:
                  isPlus || designConfig.isPlusEdition
                    ? 'repeating-linear-gradient(135deg, rgba(197,155,72,0.09) 0px, rgba(197,155,72,0.09) 2px, transparent 2px, transparent 16px)'
                    : undefined,
              }}
            >
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[11px] font-medium text-white/95 backdrop-blur-xs">
                  <span
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: designConfig.sealColor }}
                  >
                    {designConfig.sealStyle === 'floral' ? (
                      <Flower2 className="h-2.5 w-2.5 text-white" aria-hidden="true" />
                    ) : designConfig.sealStyle === 'star' ? (
                      <Sparkles className="h-2.5 w-2.5 text-white" aria-hidden="true" />
                    ) : designConfig.sealStyle === 'mail' ? (
                      <Mail className="h-2.5 w-2.5 text-white" aria-hidden="true" />
                    ) : designConfig.sealStyle === 'monogram' ? (
                      <span className="font-['Cormorant_Garamond'] text-[8px] font-bold text-white">
                        {(designConfig.sealText?.trim() || 'D').slice(0, 2).toUpperCase()}
                      </span>
                    ) : (
                      <Heart className="h-2.5 w-2.5 fill-current text-white" aria-hidden="true" />
                    )}
                  </span>
                  {lang === 'en' ? 'Envelope & Wax Seal' : 'Amplop & Segel Lilin'}
                </span>
                <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-medium text-white/90">
                  {(activeTemplate?.name || 'Dearly')}
                </span>
              </div>

              <article
                onClick={() => setSelectedStickerId(null)}
                className={`dearly-letter-sheet relative mx-auto overflow-hidden rounded-3xl border p-4 shadow-xl sm:p-6 ${
                  designConfig.paperStyle
                } ${
                  isMidnightPaper
                    ? 'border-white/10'
                    : isLuxuryPreview
                      ? 'border-[#C59B48]/50 ring-1 ring-[#C59B48]/50'
                      : 'border-[#E5D7C6]'
                }`}
                style={{ color: designConfig.textColor }}
              >
                <LetterStickersLayer
                  stickers={activeStickers}
                  interactive
                  selectedId={selectedStickerId}
                  onSelect={setSelectedStickerId}
                  onMove={handleMoveSticker}
                  onRemove={handleRemoveSticker}
                />
                {isLuxuryPreview && (
                  <>
                    <PaperGrainOverlay />
                    <LuxuryWatermark
                      ornament={designConfig.ornament}
                      color={designConfig.sealColor}
                    />
                  </>
                )}
                <div
                  className={`relative rounded-2xl px-6 py-8 sm:px-10 sm:py-10 ${
                    isLuxuryPreview
                      ? 'border-2 border-[#C59B48]/45'
                      : 'border border-current/15'
                  }`}
                >
                  {isLuxuryPreview &&
                    designConfig.showCorners !== false && (
                      <CornerOrnaments ornament={designConfig.ornament} color="#C59B48" />
                    )}

                  {/* Top Header & Postage Stamp (Plus) */}
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div className="flex-1">
                      {designConfig.dateLine && (
                        <p className="text-xs tracking-wide opacity-70">
                          {designConfig.dateLine}
                        </p>
                      )}
                    </div>
                    {isLuxuryPreview &&
                      designConfig.showStamp !== false && (
                        <PostageStamp
                          ornament={designConfig.ornament}
                          sealColor="#C59B48"
                        />
                      )}
                  </div>

                  {/* Live Salutation / Album Header */}
                  {isScrapbook && designConfig.scrapbookSubtitle && (
                    <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46]/10 px-3 py-0.5 text-xs font-semibold text-[#7A2840]">
                      <Camera className="h-3.5 w-3.5" />
                      {designConfig.scrapbookSubtitle}
                    </p>
                  )}

                  {designConfig.salutation ? (
                    <p
                      className="text-xl italic sm:text-2xl"
                      style={{ fontFamily: designConfig.fontFamily }}
                    >
                      {designConfig.salutation}
                    </p>
                  ) : (
                    recipientName && (
                      <p className="font-['Caveat'] text-2xl opacity-85 sm:text-3xl">
                        {t('recipient.dear')} {recipientName},
                      </p>
                    )
                  )}

                  <h1
                    className="mt-1 text-2xl font-bold sm:text-3xl"
                    style={{ fontFamily: designConfig.fontFamily }}
                  >
                    {title || (isScrapbook ? 'Judul Album Polaroid' : 'Judul Surat')}
                  </h1>

                  {/* Live Sanitized Body / Scrapbook Intro */}
                  {stripHtml(cleanPreviewHtml) ? (
                    <div
                      className={`dearly-prose mt-6 ${previewFontSizeClass}`}
                      style={{ fontFamily: designConfig.fontFamily }}
                      dangerouslySetInnerHTML={{ __html: cleanPreviewHtml }}
                    />
                  ) : !isScrapbook ? (
                    <p className={`mt-6 italic opacity-55 ${previewFontSizeClass}`}>
                      {t('editor.contentPlaceholder')}
                    </p>
                  ) : null}

                  {/* Attached Media Preview: Scrapbook Polaroid Album or Standard Letter Photos */}
                  {isScrapbook ? (
                    <ScrapbookAlbumView
                      photos={photos}
                      voices={voices}
                      designConfig={designConfig}
                      title={title}
                      recipientName={recipientName}
                      isLuxury={Boolean(isPlus || designConfig.isPlusEdition)}
                      isEn={lang === 'en'}
                      compactPreview
                    />
                  ) : (
                    photos.length > 0 && (
                      <div className="mt-7 grid gap-5 sm:grid-cols-2">
                        {photos.map((photo, idx) => {
                          const customCaption = designConfig.photoCaptions?.[photo.id]?.trim();
                          return photo.signedUrl ? (
                            isPlus || designConfig.isPlusEdition ? (
                              <PolaroidPhoto
                                key={photo.id}
                                src={photo.signedUrl}
                                alt={photo.original_filename || 'Kenangan'}
                                caption={customCaption}
                                index={idx}
                              />
                            ) : (
                              <figure
                                key={photo.id}
                                className="overflow-hidden rounded-xl border border-[#EAE0D2] bg-white p-2 shadow-xs"
                              >
                                <img
                                  src={photo.signedUrl}
                                  alt={customCaption || photo.original_filename}
                                  className="h-36 w-full rounded-lg object-cover"
                                />
                                {customCaption && (
                                  <figcaption className="mt-1.5 text-center font-['Caveat'] text-base text-[#5A4A4E]">
                                    {customCaption}
                                  </figcaption>
                                )}
                              </figure>
                            )
                          ) : null;
                        })}
                      </div>
                    )
                  )}

                  {(selectedTrack || voices.length > 0) && (
                    <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-[#5A4A4E]">
                      {selectedTrack && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E8] px-3 py-1">
                          <Music className="h-3 w-3 text-[#7A2840]" />
                          {selectedTrack.title}
                        </span>
                      )}
                      {voices.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E8] px-3 py-1">
                          <Mic className="h-3 w-3 text-[#7A2840]" />
                          {voices.length} pesan suara terlampir
                        </span>
                      )}
                    </div>
                  )}

                  {/* Live Sign-off & P.S. */}
                  {(designConfig.closingLine ||
                    designConfig.signature ||
                    designConfig.signatureDataUrl ||
                    designConfig.postscript) && (
                    <div className="mt-10 flex flex-col-reverse items-start justify-between gap-4 border-t border-current/15 pt-5 sm:flex-row sm:items-end">
                      {designConfig.postscript ? (
                        <p className="font-['Caveat'] text-lg opacity-80 sm:max-w-xs">
                          {designConfig.postscript}
                        </p>
                      ) : (
                        <span />
                      )}
                      <div className="w-full text-right sm:w-auto">
                        {designConfig.closingLine && (
                          <p className="text-xs opacity-75">{designConfig.closingLine}</p>
                        )}
                        {(isPlus || legacyPlusLocked) &&
                        designConfig.signatureMode === 'drawn' &&
                        designConfig.signatureDataUrl ? (
                          <div className="mt-1.5 flex flex-col items-end">
                            <img
                              src={designConfig.signatureDataUrl}
                              alt={designConfig.signature || 'Tanda tangan'}
                              className="h-16 w-auto max-w-[220px] object-contain"
                            />
                            {designConfig.signature && (
                              <p className="mt-0.5 font-['Caveat'] text-lg opacity-85">
                                {designConfig.signature}
                              </p>
                            )}
                          </div>
                        ) : (
                          designConfig.signature && (
                            <p className="mt-1 font-['Caveat'] text-2xl sm:text-3xl">
                              {designConfig.signature}
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>

      {/* Live Envelope Modal Preview */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
            <span className="rounded-full bg-[#7A2840]/10 px-3 py-1 text-xs font-semibold text-[#7A2840]">
              {t('editor.previewMode')}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-full border border-[#DFD4C7] bg-white p-2 text-[#261B1E] hover:border-[#7A2840]"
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
      {shareUrl && (
        <QrCodeModal
          open={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
          url={shareUrl}
          title={title || 'Surat Dearly'}
          recipientName={recipientName}
        />
      )}
    </div>
  );
}
