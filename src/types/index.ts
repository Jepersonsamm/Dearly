export type Language = 'id' | 'en';

export type UserRole = 'user' | 'admin';

export type LetterStatus =
  | 'draft'
  | 'scheduled'
  | 'published'
  | 'expired'
  | 'archived'
  | 'disabled';

export type MediaType = 'image' | 'audio' | 'voice';

export type LetterEventType =
  | 'letter_published'
  | 'letter_opened'
  | 'envelope_opened'
  | 'letter_viewed'
  | 'audio_played'
  | 'password_failed'
  | 'recipient_reaction'
  | 'recipient_reply';

export type PaperStyle =
  | 'paper-cream'
  | 'paper-vintage'
  | 'paper-blush'
  | 'paper-midnight'
  | 'paper-sage';

export type OrnamentType = 'none' | 'floral' | 'hearts' | 'stars' | 'botanical';

export type AnimationEffect = 'none' | 'petals' | 'confetti' | 'typewriter';

export type SealStyle = 'mail' | 'heart' | 'floral' | 'star' | 'monogram';

export interface LetterSticker {
  id: string;
  stickerId: string;
  /** Horizontal position in percent (0-100) relative to letter sheet */
  x: number;
  /** Vertical position in percent (0-100) relative to letter sheet */
  y: number;
  /** Sticker size in px (28-96) */
  size: number;
  /** Rotation in degrees (-45 to 45) */
  rotation: number;
}

export interface LetterDesignConfig {
  paperStyle: PaperStyle;
  fontFamily: 'Playfair Display' | 'Cormorant Garamond' | 'Lora' | 'Caveat' | 'Plus Jakarta Sans';
  fontSize: 'sm' | 'md' | 'lg';
  textColor: string;
  envelopeColor: string;
  sealColor: string;
  sealStyle?: SealStyle;
  sealText?: string;
  ornament: OrnamentType;
  animationEffect: AnimationEffect;
  signature: string;
  signatureMode?: 'typed' | 'drawn';
  signatureDataUrl?: string | null;
  dateLine?: string;
  salutation?: string;
  closingLine?: string;
  postscript?: string;
  showStamp?: boolean;
  showCorners?: boolean;
  isPlusEdition?: boolean;
  musicVolume?: number;
  stickers?: LetterSticker[];
  photoCaptions?: Record<string, string>;
  format?: 'letter' | 'scrapbook';
  scrapbookSubtitle?: string;
  scrapbookLayout?: 'board' | 'timeline' | 'flipbook';
  photoDates?: Record<string, string>;
  photoStories?: Record<string, string>;
  photoVoiceIds?: Record<string, string>;
  lockMode?: 'password' | 'riddle';
  riddleQuestion?: string;
  riddleHint?: string;
}

export interface Profile {
  id: string;
  email?: string;
  display_name: string;
  avatar_url: string | null;
  preferred_language: Language;
  role: UserRole;
  referral_code?: string | null;
  referred_by?: string | null;
  bonus_letter_slots?: number;
  created_at: string;
  updated_at: string;
}

export interface LetterTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  thumbnail_path: string | null;
  design_config: LetterDesignConfig;
  is_premium: boolean;
  is_active: boolean;
  created_at: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  storage_path: string;
  duration_seconds: number;
  is_premium: boolean;
  is_active: boolean;
  created_at: string;
  signedUrl?: string | null;
}

export interface Letter {
  id: string;
  user_id: string;
  template_id: string | null;
  music_track_id: string | null;
  title: string;
  recipient_name: string;
  content: string;
  status: LetterStatus;
  design_config: LetterDesignConfig;
  share_token_hash: string | null;
  has_password?: boolean;
  password_hash?: string | null;
  scheduled_at: string | null;
  published_at: string | null;
  expires_at: string | null;
  max_views: number | null;
  view_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  /** Only cached locally for newly published share links during current session/demo */
  last_share_token?: string | null;
}

export interface LetterMedia {
  id: string;
  letter_id: string;
  media_type: MediaType;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  duration_seconds: number | null;
  sort_order: number;
  created_at: string;
  signedUrl?: string | null;
}

export interface LetterRecipient {
  id: string;
  letter_id: string;
  recipient_name: string;
  recipient_email: string | null;
  created_at: string;
}

export interface LetterEvent {
  id: string;
  letter_id: string;
  event_type: LetterEventType;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: 'free' | 'premium' | string;
  price: number;
  currency: string;
  feature_limits: {
    max_letters: number;
    max_photos_per_letter: number;
    max_voice_seconds: number;
    custom_music_upload: boolean;
    premium_templates: boolean;
    scheduled_send: boolean;
    password_protection: boolean;
  };
  is_active: boolean;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_id: string;
  status: 'active' | 'canceled' | 'expired' | 'past_due' | 'trialing';
  starts_at: string;
  ends_at: string | null;
  created_at: string;
  plan?: SubscriptionPlan;
}

export interface Payment {
  id: string;
  user_id: string;
  subscription_id: string | null;
  provider: string;
  provider_reference: string | null;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';
  paid_at: string | null;
  created_at: string;
  proof_path?: string | null;
  sender_name?: string | null;
  note?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
}

export interface ManualQrisConfig {
  enabled: boolean;
  qris_image_url: string;
  merchant_name: string;
  whatsapp_number?: string;
  instructions_id: string;
  instructions_en: string;
}

export interface PlusMaintenanceConfig {
  enabled: boolean;
  banner_enabled: boolean;
  block_checkout: boolean;
  title_id: string;
  message_id: string;
  title_en: string;
  message_en: string;
}

export interface PublicLetterResponse {
  requiresPassword: boolean;
  isScheduled?: boolean;
  scheduledAt?: string | null;
  letterMeta?: {
    id: string;
    title: string;
    recipient_name: string;
    envelopeColor: string;
    sealColor: string;
    lockMode?: 'password' | 'riddle';
    riddleQuestion?: string | null;
    riddleHint?: string | null;
  };
  letter?: {
    id: string;
    title: string;
    recipient_name: string;
    content: string;
    design_config: LetterDesignConfig;
    published_at: string | null;
    view_count: number;
    max_views: number | null;
  };
  media?: LetterMedia[];
  musicTrack?: MusicTrack | null;
}

export interface ReferralRecord {
  id: string;
  referred_name: string;
  status: 'pending' | 'rewarded';
  bonus_slots_awarded: number;
  plus_days_awarded: number;
  created_at: string;
}

export interface ReferralSummary {
  referral_code: string;
  bonus_letter_slots: number;
  referred_by: string | null;
  total_referred: number;
  total_plus_days_earned: number;
  next_plus_milestone_progress: number;
  referrals: ReferralRecord[];
}

export interface ApplyReferralResult {
  success: boolean;
  referrer_name: string;
  bonus_slots_awarded: number;
  plus_days_awarded: number;
}
