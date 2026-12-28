import {
  ApplyReferralResult,
  Letter,
  LetterDesignConfig,
  LetterEvent,
  LetterMedia,
  LetterRecipient,
  LetterTemplate,
  ManualQrisConfig,
  MusicTrack,
  Payment,
  PlusMaintenanceConfig,
  Profile,
  PublicLetterResponse,
  ReferralSummary,
  Subscription,
  SubscriptionPlan,
} from '@/types';
import {
  generateRandomToken,
  hashPasswordLocal,
  sha256Hex,
  verifyPasswordLocal,
} from './crypto';
import { FREE_FEATURE_LIMITS } from './planLimits';
import { sanitizeLetterHtml } from './sanitize';

const STORAGE_KEY = 'dearly_demo_db_v1';

interface DemoUserRecord {
  id: string;
  email: string;
  password: string;
}

interface DemoDB {
  users: DemoUserRecord[];
  currentUserId: string | null;
  profiles: Profile[];
  templates: LetterTemplate[];
  musicTracks: MusicTrack[];
  letters: Letter[];
  letterMedia: LetterMedia[];
  letterRecipients: LetterRecipient[];
  letterEvents: LetterEvent[];
  letterFavorites: { id: string; user_id: string; letter_id: string; created_at: string }[];
  plans: SubscriptionPlan[];
  subscriptions: Subscription[];
  payments: Payment[];
  referrals?: {
    id: string;
    referrer_id: string;
    referred_id: string;
    referral_code: string;
    status: 'pending' | 'rewarded';
    bonus_slots_awarded: number;
    plus_days_awarded: number;
    created_at: string;
  }[];
}

export const DEFAULT_DESIGN_CONFIG: LetterDesignConfig = {
  paperStyle: 'paper-cream',
  fontFamily: 'Playfair Display',
  fontSize: 'md',
  textColor: '#2C1E21',
  envelopeColor: '#8B2E46',
  sealColor: '#C59B48',
  ornament: 'floral',
  animationEffect: 'petals',
  signature: 'Dengan segenap hati,',
  musicVolume: 0.45,
};

const SEED_TEMPLATES: LetterTemplate[] = [
  {
    id: 'tpl-rosewood',
    name: 'Mawar Senja',
    description:
      'Amplop merah muda pucat berpadu kertas putih gading dan segel lilin burgundy untuk ungkapan rindu yang hangat.',
    category: 'Surat Cinta',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'md',
      textColor: '#261B1E',
      envelopeColor: '#F2DCE0',
      sealColor: '#8B2E46',
      ornament: 'floral',
      animationEffect: 'petals',
      signature: 'Dengan segenap hati,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-midnight',
    name: 'Malam Berbintang',
    description:
      'Balutan amplop beludru gelap dengan kertas krem hangat dan segel lilin emas untuk merayakan malam penuh kenangan.',
    category: 'Hari Jadi',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-vintage',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'lg',
      textColor: '#2C1E21',
      envelopeColor: '#241B1E',
      sealColor: '#C59B48',
      ornament: 'stars',
      animationEffect: 'typewriter',
      signature: 'Selamanya milikmu,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-sage',
    name: 'Kebun Melati',
    description:
      'Nuansa hijau daun sage yang menenangkan dengan segel botani, cocok untuk ucapan terima kasih yang tulus kepada pasangan.',
    category: 'Kasih Tenang',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 'md',
      textColor: '#26382E',
      envelopeColor: '#E5EBE7',
      sealColor: '#4E6557',
      ornament: 'botanical',
      animationEffect: 'petals',
      signature: 'Dengan penuh kasih,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-parchment',
    name: 'Janji Sampanye',
    description:
      'Sutra sampanye bertekstur halus dan cap lilin keemasan untuk menyampaikan janji suci di momen paling berharga.',
    category: 'Lamaran',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'md',
      textColor: '#3D2B1F',
      envelopeColor: '#EAE0D2',
      sealColor: '#C59B48',
      ornament: 'stars',
      animationEffect: 'none',
      signature: 'Untuk selamanya,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-blush',
    name: 'Anggur Klasik',
    description:
      'Amplop merah marun pekat dengan kertas perkamen lembut untuk surat cinta panjang penuh gairah dan ketulusan.',
    category: 'Rindu Mendalam',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-vintage',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'lg',
      textColor: '#2C1E21',
      envelopeColor: '#7B2840',
      sealColor: '#561B33',
      ornament: 'hearts',
      animationEffect: 'confetti',
      signature: 'Selalu merindukanmu,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-paris',
    name: 'Pagi di Paris',
    description:
      'Kesederhanaan kertas linen hangat dengan sentuhan mawar pastel untuk sapaan manis di awal hari.',
    category: 'Catatan Pagi',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'md',
      textColor: '#2C1E21',
      envelopeColor: '#EFE6D9',
      sealColor: '#D6A5AC',
      ornament: 'floral',
      animationEffect: 'petals',
      signature: 'Selamat pagi, sayang,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-birthday-free',
    name: 'Lilin & Harapan',
    description:
      'Amplop merah muda hangat dengan kertas krem cerah dan segel bintang emas untuk ucapan ulang tahun yang berkesan.',
    category: 'Ulang Tahun',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'md',
      textColor: '#2C1E21',
      envelopeColor: '#F6DDE3',
      sealColor: '#C59B48',
      sealStyle: 'star',
      ornament: 'stars',
      animationEffect: 'confetti',
      signature: 'Selamat ulang tahun,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-birthday-plus',
    name: 'Kado Tengah Malam',
    description:
      'Amplop burgundy beludru dengan aksen emas, confetti meriah, dan kertas perkamen hangat untuk perayaan ulang tahun spesial.',
    category: 'Ulang Tahun',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-vintage',
      fontFamily: 'Playfair Display',
      fontSize: 'lg',
      textColor: '#2C1E21',
      envelopeColor: '#6D2135',
      sealColor: '#C59B48',
      sealStyle: 'star',
      ornament: 'stars',
      animationEffect: 'confetti',
      signature: 'Dengan doa terbaik,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-congrats-free',
    name: 'Langkah Gemilang',
    description:
      'Nuansa hijau sage modern dengan kertas bersih dan segel emas untuk merayakan wisuda, pekerjaan baru, atau pencapaian hebat.',
    category: 'Ucapan Selamat',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 'md',
      textColor: '#24352B',
      envelopeColor: '#DCE6DF',
      sealColor: '#4E6557',
      sealStyle: 'star',
      ornament: 'botanical',
      animationEffect: 'confetti',
      signature: 'Bangga padamu,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-congrats-plus',
    name: 'Pita Keemasan',
    description:
      'Amplop sampanye elegan dengan ornamen foil emas dan confetti lembut untuk ucapan selamat pernikahan, promosi, atau momen prestasi.',
    category: 'Ucapan Selamat',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'lg',
      textColor: '#3D2B1F',
      envelopeColor: '#EFE3CE',
      sealColor: '#C59B48',
      sealStyle: 'star',
      ornament: 'stars',
      animationEffect: 'confetti',
      signature: 'Selamat dan sukses selalu,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-holiday-free',
    name: 'Silaturahmi Hangat',
    description:
      'Amplop hijau botani lembut berpadu kertas krem dan segel bunga untuk ucapan Hari Raya penuh kehangatan dan ketulusan.',
    category: 'Hari Raya',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-sage',
      fontFamily: 'Lora',
      fontSize: 'md',
      textColor: '#24352B',
      envelopeColor: '#D9E6DC',
      sealColor: '#4E6557',
      sealStyle: 'floral',
      ornament: 'botanical',
      animationEffect: 'petals',
      signature: 'Salam hangat,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-holiday-plus',
    name: 'Cahaya Hari Raya',
    description:
      'Balutan amplop hijau zamrud pekat dengan segel lilin emas dan ornamen klasik untuk ucapan Idul Fitri, Natal, dan hari suci lainnya.',
    category: 'Hari Raya',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-vintage',
      fontFamily: 'Cormorant Garamond',
      fontSize: 'lg',
      textColor: '#24352B',
      envelopeColor: '#234235',
      sealColor: '#C59B48',
      sealStyle: 'floral',
      ornament: 'stars',
      animationEffect: 'petals',
      signature: 'Selamat Hari Raya,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-newyear-free',
    name: 'Lembaran Baru',
    description:
      'Kertas linen terang dan amplop krem bersih dengan efek ketik klasik untuk menyambut awal tahun penuh harapan baru.',
    category: 'Tahun Baru',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-cream',
      fontFamily: 'Lora',
      fontSize: 'md',
      textColor: '#261B1E',
      envelopeColor: '#EDE5D8',
      sealColor: '#8B2E46',
      sealStyle: 'star',
      ornament: 'stars',
      animationEffect: 'typewriter',
      signature: 'Selamat Tahun Baru,',
      musicVolume: 0.45,
    },
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tpl-newyear-plus',
    name: 'Kembang Api Tengah Malam',
    description:
      'Amplop midnight biru-gelap dengan confetti keemasan dan nuansa elegan untuk merayakan pergantian tahun bersama orang tercinta.',
    category: 'Tahun Baru',
    thumbnail_path: null,
    design_config: {
      paperStyle: 'paper-midnight',
      fontFamily: 'Playfair Display',
      fontSize: 'lg',
      textColor: '#F5EDE2',
      envelopeColor: '#1B2236',
      sealColor: '#C59B48',
      sealStyle: 'star',
      ornament: 'stars',
      animationEffect: 'confetti',
      signature: 'Menyambut tahun baru,',
      musicVolume: 0.45,
    },
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

const SEED_MUSIC: MusicTrack[] = [
  {
    id: 'trk-piano-rain',
    title: 'Letters in Rain (Piano)',
    artist: 'Dearly Studio',
    storage_path: 'builtin/piano-rain',
    duration_seconds: 120,
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'trk-golden-waltz',
    title: 'Golden Hour Waltz',
    artist: 'Dearly Studio',
    storage_path: 'builtin/golden-waltz',
    duration_seconds: 145,
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'trk-paper-boat',
    title: 'Paper Boat Memories',
    artist: 'Dearly Studio',
    storage_path: 'builtin/paper-boat',
    duration_seconds: 110,
    is_premium: false,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'trk-midnight-lullaby',
    title: 'Midnight Lullaby',
    artist: 'Dearly Studio',
    storage_path: 'builtin/midnight-lullaby',
    duration_seconds: 165,
    is_premium: true,
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

const SEED_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-free',
    name: 'Free',
    code: 'free',
    price: 0,
    currency: 'IDR',
    feature_limits: {
      max_letters: 3,
      max_photos_per_letter: 2,
      max_voice_seconds: 60,
      custom_music_upload: false,
      premium_templates: false,
      scheduled_send: false,
      password_protection: true,
    },
    is_active: true,
  },
  {
    id: 'plan-premium',
    name: 'Dearly Plus',
    code: 'premium',
    price: 20000,
    currency: 'IDR',
    feature_limits: {
      max_letters: -1,
      max_photos_per_letter: 12,
      max_voice_seconds: 300,
      custom_music_upload: true,
      premium_templates: true,
      scheduled_send: true,
      password_protection: true,
    },
    is_active: true,
  },
];

// Precomputed SHA-256 of "demo-love-letter" so sample envelope works synchronously on first render
const DEMO_SAMPLE_TOKEN = 'demo-love-letter';
let cachedDbPromise: Promise<DemoDB> | null = null;

async function createSeedDb(): Promise<DemoDB> {
  const now = new Date().toISOString();
  const sampleHash = await sha256Hex(DEMO_SAMPLE_TOKEN);
  const demoUserId = 'user-demo-001';
  const adminUserId = 'user-admin-001';

  return {
    users: [
      { id: demoUserId, email: 'demo@dearly.app', password: 'dearly123' },
      { id: adminUserId, email: 'admin@dearly.app', password: 'admin123' },
    ],
    currentUserId: null,
    profiles: [
      {
        id: demoUserId,
        email: 'demo@dearly.app',
        display_name: 'Samuel',
        avatar_url: null,
        preferred_language: 'id',
        role: 'user',
        created_at: now,
        updated_at: now,
      },
      {
        id: adminUserId,
        email: 'admin@dearly.app',
        display_name: 'Admin Dearly',
        avatar_url: null,
        preferred_language: 'id',
        role: 'admin',
        created_at: now,
        updated_at: now,
      },
    ],
    templates: SEED_TEMPLATES,
    musicTracks: SEED_MUSIC,
    letters: [
      {
        id: 'ltr-sample-001',
        user_id: demoUserId,
        template_id: 'tpl-rosewood',
        music_track_id: 'trk-piano-rain',
        title: 'Untuk Sore yang Selalu Kutunggu',
        recipient_name: 'Madeline',
        content:
          '<p>Halo Madeline,</p><p>Terima kasih sudah menjadi alasan kenapa hari-hari biasa terasa seperti sesuatu yang patut dirayakan. Kadang hal-hal kecil—seperti secangkir kopi hangat dan obrolan singkat sebelum malam—justru yang paling ingin aku simpan lama.</p><blockquote><em>"A little letter, a lot of feelings."</em></blockquote><p>Semoga surat kecil ini membuatmu tersenyum hari ini, sama seperti caramu membuatku merasa pulang.</p>',
        status: 'published',
        design_config: { ...DEFAULT_DESIGN_CONFIG, signature: 'Dengan hangat, Samuel' },
        share_token_hash: sampleHash,
        has_password: false,
        password_hash: null,
        scheduled_at: null,
        published_at: now,
        expires_at: null,
        max_views: null,
        view_count: 3,
        is_active: true,
        created_at: now,
        updated_at: now,
        last_share_token: DEMO_SAMPLE_TOKEN,
      },
      {
        id: 'ltr-draft-002',
        user_id: demoUserId,
        template_id: 'tpl-parchment',
        music_track_id: 'trk-paper-boat',
        title: 'Catatan Terima Kasih untuk Ibu',
        recipient_name: 'Ibu Tersayang',
        content:
          '<p>Bu, terima kasih untuk setiap doa yang tidak pernah putus di setiap langkahku...</p>',
        status: 'draft',
        design_config: { ...SEED_TEMPLATES[1].design_config },
        share_token_hash: null,
        has_password: false,
        password_hash: null,
        scheduled_at: null,
        published_at: null,
        expires_at: null,
        max_views: null,
        view_count: 0,
        is_active: true,
        created_at: now,
        updated_at: now,
        last_share_token: null,
      },
    ],
    letterMedia: [],
    letterRecipients: [
      {
        id: 'rcp-001',
        letter_id: 'ltr-sample-001',
        recipient_name: 'Madeline',
        recipient_email: null,
        created_at: now,
      },
    ],
    letterEvents: [
      {
        id: 'evt-001',
        letter_id: 'ltr-sample-001',
        event_type: 'letter_published',
        metadata: {},
        created_at: now,
      },
    ],
    letterFavorites: [
      {
        id: 'fav-001',
        user_id: demoUserId,
        letter_id: 'ltr-sample-001',
        created_at: now,
      },
    ],
    plans: SEED_PLANS,
    subscriptions: [],
    payments: [],
    referrals: [],
  };
}

async function getDb(): Promise<DemoDB> {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    return JSON.parse(raw) as DemoDB;
  }
  if (!cachedDbPromise) {
    cachedDbPromise = createSeedDb().then((db) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return db;
    });
  }
  return cachedDbPromise;
}

function saveDb(db: DemoDB) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function grantUserPlusInDb(db: DemoDB, userId: string, days = 30): Subscription {
  const premiumPlan = db.plans.find((p) => p.code === 'premium');
  if (!premiumPlan) throw new Error('Premium plan missing');
  const now = new Date();
  const activeExisting = db.subscriptions
    .filter(
      (s) =>
        s.user_id === userId &&
        s.status === 'active' &&
        (!s.ends_at || new Date(s.ends_at).getTime() > now.getTime())
    )
    .sort((a, b) => {
      const am = a.ends_at ? new Date(a.ends_at).getTime() : 0;
      const bm = b.ends_at ? new Date(b.ends_at).getTime() : 0;
      return bm - am;
    })[0];

  const existingEndsMs = activeExisting?.ends_at
    ? new Date(activeExisting.ends_at).getTime()
    : 0;
  const baseMs = existingEndsMs > now.getTime() ? existingEndsMs : now.getTime();
  const endsAt = new Date(baseMs + days * 24 * 60 * 60 * 1000);

  for (const s of db.subscriptions) {
    if (s.user_id === userId && s.status === 'active') s.status = 'canceled';
  }
  const sub: Subscription = {
    id: `sub-${crypto.randomUUID()}`,
    user_id: userId,
    plan_id: premiumPlan.id,
    status: 'active',
    starts_at: now.toISOString(),
    ends_at: endsAt.toISOString(),
    created_at: now.toISOString(),
    plan: premiumPlan,
  };
  db.subscriptions.push(sub);
  return sub;
}

function generateDemoReferralCode(db: DemoDB): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existing = new Set(
    db.profiles.map((p) => p.referral_code?.toUpperCase()).filter(Boolean)
  );
  let code = '';
  do {
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    code = `DEAR-${suffix}`;
  } while (existing.has(code));
  return code;
}

function getLimitsForUser(db: DemoDB, userId: string): SubscriptionPlan['feature_limits'] {
  const now = Date.now();
  const profile = db.profiles.find((p) => p.id === userId);
  const bonus = Math.max(0, Number(profile?.bonus_letter_slots) || 0);
  const activeSub = db.subscriptions.find(
    (s) =>
      s.user_id === userId &&
      s.status === 'active' &&
      (!s.ends_at || new Date(s.ends_at).getTime() > now)
  );
  const base = !activeSub
    ? { ...FREE_FEATURE_LIMITS }
    : (() => {
        const plan = db.plans.find((p) => p.id === activeSub.plan_id);
        return plan ? { ...FREE_FEATURE_LIMITS, ...plan.feature_limits } : { ...FREE_FEATURE_LIMITS };
      })();
  if (base.max_letters >= 0 && bonus > 0) {
    base.max_letters += bonus;
  }
  return base;
}

function processScheduledAndExpired(db: DemoDB): boolean {
  const now = Date.now();
  let changed = false;
  for (const l of db.letters) {
    if (l.status === 'scheduled' && l.scheduled_at && new Date(l.scheduled_at).getTime() <= now) {
      l.status = 'published';
      l.published_at = l.published_at ?? new Date().toISOString();
      changed = true;
    }
    if (l.status === 'published' && l.expires_at && new Date(l.expires_at).getTime() <= now) {
      l.status = 'expired';
      changed = true;
    }
  }
  return changed;
}

export const demoStore = {
  async getSessionProfile(): Promise<Profile | null> {
    const db = await getDb();
    if (!db.currentUserId) return null;
    return db.profiles.find((p) => p.id === db.currentUserId) ?? null;
  },

  async signIn(email: string, password: string): Promise<Profile> {
    const db = await getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== password) {
      throw new Error('Email atau password tidak valid.');
    }
    db.currentUserId = user.id;
    saveDb(db);
    const profile = db.profiles.find((p) => p.id === user.id)!;
    return profile;
  },

  async signUp(email: string, password: string, displayName: string, lang: 'id' | 'en'): Promise<Profile> {
    const db = await getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('Email sudah terdaftar.');
    }
    const id = `user-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.users.push({ id, email, password });
    const profile: Profile = {
      id,
      email,
      display_name: displayName || email.split('@')[0],
      avatar_url: null,
      preferred_language: lang,
      role: 'user',
      created_at: now,
      updated_at: now,
    };
    db.profiles.push(profile);
    db.currentUserId = id;
    saveDb(db);
    return profile;
  },

  async signOut() {
    const db = await getDb();
    db.currentUserId = null;
    saveDb(db);
  },

  async updateProfile(userId: string, patch: Partial<Pick<Profile, 'display_name' | 'preferred_language' | 'avatar_url'>>): Promise<Profile> {
    const db = await getDb();
    const p = db.profiles.find((x) => x.id === userId);
    if (!p) throw new Error('Profile not found');
    Object.assign(p, patch, { updated_at: new Date().toISOString() });
    saveDb(db);
    return p;
  },

  async deleteAccount(userId: string) {
    const db = await getDb();
    db.letters = db.letters.filter((l) => l.user_id !== userId);
    db.letterFavorites = db.letterFavorites.filter((f) => f.user_id !== userId);
    db.profiles = db.profiles.filter((p) => p.id !== userId);
    db.users = db.users.filter((u) => u.id !== userId);
    if (db.currentUserId === userId) db.currentUserId = null;
    saveDb(db);
  },

  async listTemplates(includeInactive = false): Promise<LetterTemplate[]> {
    const db = await getDb();
    return db.templates.filter((t) => includeInactive || t.is_active);
  },

  async listMusicTracks(includeInactive = false): Promise<MusicTrack[]> {
    const db = await getDb();
    return db.musicTracks.filter((m) => includeInactive || m.is_active);
  },

  async listLetters(userId: string): Promise<Letter[]> {
    const db = await getDb();
    if (processScheduledAndExpired(db)) saveDb(db);
    return db.letters
      .filter((l) => l.user_id === userId)
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  },

  async getLetter(userId: string, letterId: string): Promise<Letter | null> {
    const db = await getDb();
    if (processScheduledAndExpired(db)) saveDb(db);
    const letter = db.letters.find((l) => l.id === letterId);
    if (!letter || letter.user_id !== userId) return null;
    return letter;
  },

  async createLetter(
    userId: string,
    payload: {
      title: string;
      recipient_name: string;
      content: string;
      template_id?: string | null;
      music_track_id?: string | null;
      design_config: LetterDesignConfig;
    }
  ): Promise<Letter> {
    const db = await getDb();
    const limits = getLimitsForUser(db, userId);
    const userLetters = db.letters.filter((l) => l.user_id === userId);
    if (limits.max_letters >= 0 && userLetters.length >= limits.max_letters) {
      throw new Error(`Batas maksimal ${limits.max_letters} surat untuk paket Free tercapai.`);
    }
    if (payload.template_id) {
      const tpl = db.templates.find((t) => t.id === payload.template_id);
      if (tpl?.is_premium && !limits.premium_templates) {
        throw new Error('Template ini memerlukan paket Dearly Plus.');
      }
    }
    if (payload.music_track_id) {
      const trk = db.musicTracks.find((m) => m.id === payload.music_track_id);
      if (trk?.is_premium && !limits.premium_templates) {
        throw new Error('Track musik ini memerlukan paket Dearly Plus.');
      }
    }
    const now = new Date().toISOString();
    const letter: Letter = {
      id: `ltr-${crypto.randomUUID()}`,
      user_id: userId,
      template_id: payload.template_id ?? null,
      music_track_id: payload.music_track_id ?? null,
      title: payload.title || 'Surat Tanpa Judul',
      recipient_name: payload.recipient_name || '',
      content: sanitizeLetterHtml(payload.content || ''),
      status: 'draft',
      design_config: payload.design_config,
      share_token_hash: null,
      has_password: false,
      password_hash: null,
      scheduled_at: null,
      published_at: null,
      expires_at: null,
      max_views: null,
      view_count: 0,
      is_active: true,
      created_at: now,
      updated_at: now,
      last_share_token: null,
    };
    db.letters.unshift(letter);
    saveDb(db);
    return letter;
  },

  async updateLetter(
    userId: string,
    letterId: string,
    patch: Partial<
      Pick<
        Letter,
        | 'title'
        | 'recipient_name'
        | 'content'
        | 'template_id'
        | 'music_track_id'
        | 'design_config'
        | 'status'
        | 'is_active'
      >
    >
  ): Promise<Letter> {
    const db = await getDb();
    const letter = db.letters.find((l) => l.id === letterId && l.user_id === userId);
    if (!letter) throw new Error('Letter not found');
    const limits = getLimitsForUser(db, userId);
    if (patch.template_id && patch.template_id !== letter.template_id) {
      const tpl = db.templates.find((t) => t.id === patch.template_id);
      if (tpl?.is_premium && !limits.premium_templates) {
        throw new Error('Template ini memerlukan paket Dearly Plus.');
      }
    }
    if (patch.music_track_id && patch.music_track_id !== letter.music_track_id) {
      const trk = db.musicTracks.find((m) => m.id === patch.music_track_id);
      if (trk?.is_premium && !limits.premium_templates) {
        throw new Error('Track musik ini memerlukan paket Dearly Plus.');
      }
    }
    if (patch.content !== undefined) {
      patch.content = sanitizeLetterHtml(patch.content);
    }
    Object.assign(letter, patch, { updated_at: new Date().toISOString() });
    saveDb(db);
    return letter;
  },

  async deleteLetter(userId: string, letterId: string) {
    const db = await getDb();
    db.letters = db.letters.filter((l) => !(l.id === letterId && l.user_id === userId));
    db.letterMedia = db.letterMedia.filter((m) => m.letter_id !== letterId);
    db.letterFavorites = db.letterFavorites.filter((f) => f.letter_id !== letterId);
    saveDb(db);
  },

  async listLetterMedia(letterId: string): Promise<LetterMedia[]> {
    const db = await getDb();
    return db.letterMedia
      .filter((m) => m.letter_id === letterId)
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  async addLetterMedia(
    letterId: string,
    media: Omit<LetterMedia, 'id' | 'letter_id' | 'created_at'>
  ): Promise<LetterMedia> {
    const db = await getDb();
    const record: LetterMedia = {
      ...media,
      id: `med-${crypto.randomUUID()}`,
      letter_id: letterId,
      created_at: new Date().toISOString(),
    };
    db.letterMedia.push(record);
    saveDb(db);
    return record;
  },

  async removeLetterMedia(mediaId: string) {
    const db = await getDb();
    db.letterMedia = db.letterMedia.filter((m) => m.id !== mediaId);
    saveDb(db);
  },

  async listFavorites(userId: string): Promise<string[]> {
    const db = await getDb();
    return db.letterFavorites.filter((f) => f.user_id === userId).map((f) => f.letter_id);
  },

  async toggleFavorite(userId: string, letterId: string): Promise<boolean> {
    const db = await getDb();
    const idx = db.letterFavorites.findIndex(
      (f) => f.user_id === userId && f.letter_id === letterId
    );
    if (idx >= 0) {
      db.letterFavorites.splice(idx, 1);
      saveDb(db);
      return false;
    }
    db.letterFavorites.push({
      id: `fav-${crypto.randomUUID()}`,
      user_id: userId,
      letter_id: letterId,
      created_at: new Date().toISOString(),
    });
    saveDb(db);
    return true;
  },

  async listLetterEvents(letterId: string): Promise<LetterEvent[]> {
    const db = await getDb();
    return db.letterEvents
      .filter((e) => e.letter_id === letterId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async publishLetter(
    userId: string,
    params: {
      letterId: string;
      password?: string | null;
      expiresAt?: string | null;
      maxViews?: number | null;
      scheduledAt?: string | null;
    }
  ): Promise<{ letter: Letter; shareToken: string }> {
    const db = await getDb();
    const letter = db.letters.find((l) => l.id === params.letterId && l.user_id === userId);
    if (!letter) throw new Error('Letter not found');

    const rawToken = generateRandomToken(20);
    const tokenHash = await sha256Hex(rawToken);
    const isRiddle = letter.design_config.lockMode === 'riddle';
    const normalizedSecret = params.password
      ? isRiddle
        ? params.password.trim().toLowerCase()
        : params.password
      : '';
    const passwordHash = normalizedSecret ? await hashPasswordLocal(normalizedSecret) : null;

    const now = new Date();
    const scheduleDate = params.scheduledAt ? new Date(params.scheduledAt) : null;
    const isScheduled = scheduleDate !== null && scheduleDate.getTime() > now.getTime();
    const limits = getLimitsForUser(db, userId);
    if (isScheduled && !limits.scheduled_send) {
      throw new Error('Pengiriman terjadwal memerlukan paket Dearly Plus.');
    }

    letter.share_token_hash = tokenHash;
    letter.password_hash = passwordHash;
    letter.has_password = Boolean(passwordHash);
    letter.expires_at = params.expiresAt || null;
    letter.max_views = params.maxViews && params.maxViews > 0 ? params.maxViews : null;
    letter.scheduled_at = isScheduled ? scheduleDate!.toISOString() : null;
    letter.published_at = isScheduled ? null : now.toISOString();
    letter.status = isScheduled ? 'scheduled' : 'published';
    letter.is_active = true;
    letter.last_share_token = rawToken;
    letter.updated_at = now.toISOString();

    db.letterEvents.push({
      id: `evt-${crypto.randomUUID()}`,
      letter_id: letter.id,
      event_type: 'letter_published',
      metadata: { scheduled: isScheduled },
      created_at: now.toISOString(),
    });

    saveDb(db);
    return { letter, shareToken: rawToken };
  },

  async getPublicLetter(token: string): Promise<PublicLetterResponse> {
    const db = await getDb();
    if (processScheduledAndExpired(db)) saveDb(db);

    const tokenHash = await sha256Hex(token);
    const letter = db.letters.find((l) => l.share_token_hash === tokenHash);
    if (!letter) throw new Error('not_found');
    if (!letter.is_active || letter.status === 'disabled') throw new Error('disabled');
    if (letter.status === 'draft' || letter.status === 'archived') {
      throw new Error('unavailable');
    }
    if (letter.status === 'scheduled') {
      if (letter.scheduled_at && new Date(letter.scheduled_at).getTime() > Date.now()) {
        return {
          requiresPassword: false,
          isScheduled: true,
          scheduledAt: letter.scheduled_at,
          letterMeta: {
            id: letter.id,
            title: letter.title,
            recipient_name: letter.recipient_name,
            envelopeColor: letter.design_config.envelopeColor,
            sealColor: letter.design_config.sealColor,
          },
        };
      }
      throw new Error('unavailable');
    }
    if (letter.status === 'expired' || (letter.expires_at && new Date(letter.expires_at) <= new Date())) {
      letter.status = 'expired';
      saveDb(db);
      throw new Error('expired');
    }
    if (letter.max_views !== null && letter.view_count >= letter.max_views) {
      throw new Error('max_views_reached');
    }

    if (letter.password_hash) {
      const isRiddle =
        letter.design_config.lockMode === 'riddle' &&
        Boolean(letter.design_config.riddleQuestion?.trim());
      return {
        requiresPassword: true,
        letterMeta: {
          id: letter.id,
          title: letter.title,
          recipient_name: letter.recipient_name,
          envelopeColor: letter.design_config.envelopeColor,
          sealColor: letter.design_config.sealColor,
          lockMode: isRiddle ? 'riddle' : 'password',
          riddleQuestion: isRiddle ? letter.design_config.riddleQuestion : null,
          riddleHint: isRiddle ? letter.design_config.riddleHint || null : null,
        },
      };
    }

    letter.view_count += 1;
    db.letterEvents.push({
      id: `evt-${crypto.randomUUID()}`,
      letter_id: letter.id,
      event_type: 'letter_opened',
      metadata: { view_count: letter.view_count },
      created_at: new Date().toISOString(),
    });
    saveDb(db);

    const media = db.letterMedia.filter((m) => m.letter_id === letter.id);
    const rawTrack = letter.music_track_id
      ? db.musicTracks.find((t) => t.id === letter.music_track_id) ?? null
      : null;
    const musicTrack = rawTrack
      ? {
          ...rawTrack,
          signedUrl:
            !rawTrack.storage_path.startsWith('builtin/') &&
            (rawTrack.storage_path.startsWith('data:') || rawTrack.storage_path.startsWith('http'))
              ? rawTrack.storage_path
              : null,
        }
      : null;

    return {
      requiresPassword: false,
      letter: {
        id: letter.id,
        title: letter.title,
        recipient_name: letter.recipient_name,
        content: letter.content,
        design_config: letter.design_config,
        published_at: letter.published_at,
        view_count: letter.view_count,
        max_views: letter.max_views,
      },
      media,
      musicTrack,
    };
  },

  async unlockPublicLetter(token: string, password: string): Promise<PublicLetterResponse> {
    const db = await getDb();
    const tokenHash = await sha256Hex(token);
    const letter = db.letters.find((l) => l.share_token_hash === tokenHash);
    if (!letter) throw new Error('not_found');
    if (!letter.password_hash) throw new Error('not_password_protected');

    const candidate =
      letter.design_config.lockMode === 'riddle'
        ? password.trim().toLowerCase()
        : password;
    const ok = await verifyPasswordLocal(candidate, letter.password_hash);
    if (!ok) throw new Error('invalid_password');

    if (letter.max_views !== null && letter.view_count >= letter.max_views) {
      throw new Error('max_views_reached');
    }

    letter.view_count += 1;
    db.letterEvents.push({
      id: `evt-${crypto.randomUUID()}`,
      letter_id: letter.id,
      event_type: 'letter_opened',
      metadata: { unlocked: true, view_count: letter.view_count },
      created_at: new Date().toISOString(),
    });
    saveDb(db);

    const media = db.letterMedia.filter((m) => m.letter_id === letter.id);
    const rawTrack = letter.music_track_id
      ? db.musicTracks.find((t) => t.id === letter.music_track_id) ?? null
      : null;
    const musicTrack = rawTrack
      ? {
          ...rawTrack,
          signedUrl:
            !rawTrack.storage_path.startsWith('builtin/') &&
            (rawTrack.storage_path.startsWith('data:') || rawTrack.storage_path.startsWith('http'))
              ? rawTrack.storage_path
              : null,
        }
      : null;

    return {
      requiresPassword: false,
      letter: {
        id: letter.id,
        title: letter.title,
        recipient_name: letter.recipient_name,
        content: letter.content,
        design_config: letter.design_config,
        published_at: letter.published_at,
        view_count: letter.view_count,
        max_views: letter.max_views,
      },
      media,
      musicTrack,
    };
  },

  async sendRecipientFeedback(
    token: string,
    payload: {
      type: 'recipient_reaction' | 'recipient_reply';
      emoji?: string;
      message?: string;
      senderName?: string;
    }
  ): Promise<void> {
    if (token === 'demo-love-letter') return;
    const db = await getDb();
    const tokenHash = await sha256Hex(token);
    const letter = db.letters.find((l) => l.share_token_hash === tokenHash);
    if (!letter) throw new Error('not_found');
    db.letterEvents.push({
      id: `evt-${crypto.randomUUID()}`,
      letter_id: letter.id,
      event_type: payload.type,
      metadata: {
        ...(payload.emoji ? { emoji: payload.emoji } : {}),
        ...(payload.message ? { message: payload.message.trim().slice(0, 280) } : {}),
        ...(payload.senderName ? { sender_name: payload.senderName.trim().slice(0, 40) } : {}),
      },
      created_at: new Date().toISOString(),
    });
    saveDb(db);
  },

  async logPublicEvent(token: string, eventType: 'envelope_opened' | 'audio_played' | 'letter_viewed') {
    const db = await getDb();
    const tokenHash = await sha256Hex(token);
    const letter = db.letters.find((l) => l.share_token_hash === tokenHash);
    if (!letter) return;
    db.letterEvents.push({
      id: `evt-${crypto.randomUUID()}`,
      letter_id: letter.id,
      event_type: eventType,
      metadata: {},
      created_at: new Date().toISOString(),
    });
    saveDb(db);
  },

  async listPlans(): Promise<SubscriptionPlan[]> {
    const db = await getDb();
    return db.plans.filter((p) => p.is_active);
  },

  async getUserSubscription(userId: string): Promise<Subscription | null> {
    const db = await getDb();
    const now = Date.now();
    const sub = db.subscriptions.find(
      (s) =>
        s.user_id === userId &&
        s.status === 'active' &&
        (!s.ends_at || new Date(s.ends_at).getTime() > now)
    );
    if (!sub) return null;
    const plan = db.plans.find((p) => p.id === sub.plan_id);
    return { ...sub, plan };
  },

  async simulateUpgradePremium(userId: string): Promise<Subscription> {
    const db = await getDb();
    const premiumPlan = db.plans.find((p) => p.code === 'premium');
    if (!premiumPlan) throw new Error('Premium plan missing');
    const now = new Date();
    const sub = grantUserPlusInDb(db, userId, 30);
    db.payments.push({
      id: `pay-${crypto.randomUUID()}`,
      user_id: userId,
      subscription_id: sub.id,
      provider: 'demo_checkout',
      provider_reference: `DEMO-${Date.now()}`,
      amount: premiumPlan.price,
      currency: premiumPlan.currency,
      status: 'paid',
      paid_at: now.toISOString(),
      created_at: now.toISOString(),
    });
    saveDb(db);
    return sub;
  },

  async submitManualQrisPayment(
    userId: string,
    payload: { proofDataUrl: string; senderName?: string; note?: string }
  ): Promise<Payment> {
    const db = await getDb();
    const premiumPlan = db.plans.find((p) => p.code === 'premium');
    if (!premiumPlan) throw new Error('Premium plan missing');
    const now = new Date().toISOString();
    const payment: Payment = {
      id: `pay-${crypto.randomUUID()}`,
      user_id: userId,
      subscription_id: null,
      provider: 'qris_manual',
      provider_reference: `QRIS-${Date.now().toString(36).toUpperCase()}`,
      amount: premiumPlan.price,
      currency: premiumPlan.currency,
      status: 'pending',
      paid_at: null,
      created_at: now,
      proof_path: payload.proofDataUrl,
      sender_name: payload.senderName?.trim() || null,
      note: payload.note?.trim() || null,
      reviewed_at: null,
      reviewed_by: null,
    };
    db.payments.push(payment);
    saveDb(db);
    return payment;
  },

  async adminGrantUserPlus(userId: string, days = 30): Promise<Subscription> {
    const db = await getDb();
    const sub = grantUserPlusInDb(db, userId, days);
    saveDb(db);
    return sub;
  },

  async adminRevokeUserPlus(userId: string): Promise<void> {
    const db = await getDb();
    const nowIso = new Date().toISOString();
    for (const s of db.subscriptions) {
      if (s.user_id === userId && s.status === 'active') {
        s.status = 'canceled';
        s.ends_at = nowIso;
      }
    }
    saveDb(db);
  },

  async adminApproveManualPayment(
    paymentId: string,
    adminUserId: string,
    days = 30
  ): Promise<Payment> {
    const db = await getDb();
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('Data pembayaran tidak ditemukan.');
    if (payment.status === 'paid') return payment;
    const sub = grantUserPlusInDb(db, payment.user_id, days);
    const nowIso = new Date().toISOString();
    payment.status = 'paid';
    payment.subscription_id = sub.id;
    payment.paid_at = nowIso;
    payment.reviewed_at = nowIso;
    payment.reviewed_by = adminUserId;
    saveDb(db);
    return payment;
  },

  async adminRejectManualPayment(
    paymentId: string,
    adminUserId: string,
    reason?: string
  ): Promise<Payment> {
    const db = await getDb();
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('Data pembayaran tidak ditemukan.');
    payment.status = 'failed';
    payment.note = reason?.trim() || payment.note || 'Bukti pembayaran ditolak oleh admin.';
    payment.reviewed_at = new Date().toISOString();
    payment.reviewed_by = adminUserId;
    saveDb(db);
    return payment;
  },

  async listUserPayments(userId: string): Promise<Payment[]> {
    const db = await getDb();
    return db.payments
      .filter((p) => p.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  // Admin methods
  async adminGetOverview() {
    const db = await getDb();
    return {
      profiles: db.profiles,
      templates: db.templates,
      musicTracks: db.musicTracks,
      letters: db.letters,
      payments: db.payments,
      subscriptions: db.subscriptions,
      plans: db.plans,
    };
  },

  async adminToggleTemplate(id: string, is_active: boolean) {
    const db = await getDb();
    const t = db.templates.find((x) => x.id === id);
    if (t) t.is_active = is_active;
    saveDb(db);
  },

  async adminCreateTemplate(tpl: Omit<LetterTemplate, 'id' | 'created_at'>) {
    const db = await getDb();
    db.templates.unshift({
      ...tpl,
      id: `tpl-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
    });
    saveDb(db);
  },

  async adminUpdateTemplate(
    id: string,
    patch: Partial<Pick<LetterTemplate, 'name' | 'description' | 'category' | 'is_premium' | 'is_active'>>
  ) {
    const db = await getDb();
    const target = db.templates.find((x) => x.id === id);
    if (!target) throw new Error('Template tidak ditemukan');
    Object.assign(target, patch);
    saveDb(db);
    return target;
  },

  async adminDeleteTemplate(id: string) {
    const db = await getDb();
    db.templates = db.templates.filter((x) => x.id !== id);
    saveDb(db);
  },

  async adminCreateMusic(track: Omit<MusicTrack, 'id' | 'created_at'>): Promise<MusicTrack> {
    const db = await getDb();
    const created: MusicTrack = {
      ...track,
      id: `trk-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
    };
    db.musicTracks.push(created);
    saveDb(db);
    return created;
  },

  async adminUpdateMusic(
    id: string,
    patch: Partial<
      Pick<MusicTrack, 'title' | 'artist' | 'storage_path' | 'duration_seconds' | 'is_premium' | 'is_active'>
    >
  ): Promise<MusicTrack> {
    const db = await getDb();
    const idx = db.musicTracks.findIndex((x) => x.id === id);
    if (idx < 0) throw new Error('Track not found');
    db.musicTracks[idx] = { ...db.musicTracks[idx], ...patch };
    saveDb(db);
    return db.musicTracks[idx];
  },

  async adminDeleteMusic(id: string) {
    const db = await getDb();
    db.musicTracks = db.musicTracks.filter((x) => x.id !== id);
    saveDb(db);
  },

  async adminToggleMusic(id: string, is_active: boolean) {
    const db = await getDb();
    const m = db.musicTracks.find((x) => x.id === id);
    if (m) m.is_active = is_active;
    saveDb(db);
  },

  async adminDisableLetter(id: string, is_active: boolean) {
    const db = await getDb();
    const l = db.letters.find((x) => x.id === id);
    if (l) {
      l.is_active = is_active;
      l.status = is_active ? 'published' : 'disabled';
    }
    saveDb(db);
  },

  async getPlusMaintenance(): Promise<PlusMaintenanceConfig> {
    const fallback: PlusMaintenanceConfig = {
      enabled: false,
      banner_enabled: true,
      block_checkout: true,
      title_id: 'Fitur Dearly Plus Sedang Dalam Pemeliharaan',
      message_id:
        'Upgrade & pembayaran baru Dearly Plus sedang dalam tahap pemeliharaan sistem pembayaran. Anda tetap dapat membuat dan membagikan surat gratis seperti biasa.',
      title_en: 'Dearly Plus Upgrade Under Maintenance',
      message_en:
        'New Dearly Plus upgrades and payments are temporarily under maintenance. You can still write and share free letters as usual.',
    };
    try {
      const raw = localStorage.getItem('dearly_demo_plus_maintenance');
      if (!raw) return fallback;
      return { ...fallback, ...(JSON.parse(raw) as Partial<PlusMaintenanceConfig>) };
    } catch {
      return fallback;
    }
  },

  async adminUpdatePlusMaintenance(config: PlusMaintenanceConfig): Promise<PlusMaintenanceConfig> {
    localStorage.setItem('dearly_demo_plus_maintenance', JSON.stringify(config));
    return config;
  },

  async getManualQrisConfig(): Promise<ManualQrisConfig> {
    const demoSvg =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" fill="none">
          <rect width="220" height="220" rx="16" fill="#FFFFFF"/>
          <rect x="16" y="16" width="52" height="52" rx="6" stroke="#261B1E" stroke-width="8"/>
          <rect x="30" y="30" width="24" height="24" rx="2" fill="#8B2E46"/>
          <rect x="152" y="16" width="52" height="52" rx="6" stroke="#261B1E" stroke-width="8"/>
          <rect x="166" y="30" width="24" height="24" rx="2" fill="#8B2E46"/>
          <rect x="16" y="152" width="52" height="52" rx="6" stroke="#261B1E" stroke-width="8"/>
          <rect x="30" y="166" width="24" height="24" rx="2" fill="#8B2E46"/>
          <rect x="86" y="22" width="12" height="12" fill="#261B1E"/>
          <rect x="108" y="22" width="12" height="12" fill="#261B1E"/>
          <rect x="128" y="38" width="12" height="12" fill="#261B1E"/>
          <rect x="86" y="48" width="24" height="12" fill="#261B1E"/>
          <rect x="22" y="88" width="12" height="24" fill="#261B1E"/>
          <rect x="48" y="88" width="24" height="12" fill="#261B1E"/>
          <rect x="84" y="84" width="52" height="52" rx="10" fill="#8B2E46" fill-opacity="0.12" stroke="#8B2E46" stroke-width="3"/>
          <text x="110" y="115" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="bold" fill="#8B2E46">QRIS</text>
          <rect x="152" y="88" width="20" height="12" fill="#261B1E"/>
          <rect x="184" y="88" width="18" height="24" fill="#261B1E"/>
          <rect x="152" y="120" width="50" height="12" fill="#261B1E"/>
          <rect x="86" y="154" width="14" height="24" fill="#261B1E"/>
          <rect x="112" y="154" width="24" height="12" fill="#261B1E"/>
          <rect x="152" y="154" width="24" height="24" fill="#261B1E"/>
          <rect x="188" y="154" width="14" height="50" fill="#261B1E"/>
          <rect x="112" y="182" width="56" height="18" fill="#261B1E"/>
        </svg>`
      );
    const fallback: ManualQrisConfig = {
      enabled: true,
      qris_image_url: demoSvg,
      merchant_name: 'Dearly Studio (Demo QRIS)',
      whatsapp_number: '6281234567890',
      instructions_id:
        'Scan kode QRIS di atas via e-wallet (GoPay, OVO, DANA, ShopeePay) atau m-banking sesuai nominal, lalu unggah bukti transfer Anda.',
      instructions_en:
        'Scan the QRIS code above using your e-wallet or mobile banking app for the exact amount, then upload your payment proof.',
    };
    try {
      const raw = localStorage.getItem('dearly_demo_manual_qris');
      if (!raw) return fallback;
      return { ...fallback, ...(JSON.parse(raw) as Partial<ManualQrisConfig>) };
    } catch {
      return fallback;
    }
  },

  async adminUpdateManualQrisConfig(config: ManualQrisConfig): Promise<ManualQrisConfig> {
    localStorage.setItem('dearly_demo_manual_qris', JSON.stringify(config));
    return config;
  },

  async getMyReferralSummary(): Promise<ReferralSummary> {
    const db = await getDb();
    if (!db.currentUserId) throw new Error('Authentication required');
    const me = db.profiles.find((p) => p.id === db.currentUserId);
    if (!me) throw new Error('Profile not found');

    if (!me.referral_code) {
      me.referral_code = generateDemoReferralCode(db);
      saveDb(db);
    }

    const list = (db.referrals ?? [])
      .filter((r) => r.referrer_id === me.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const totalReferred = list.length;
    const totalPlusDays = list.reduce((sum, r) => sum + (r.plus_days_awarded || 0), 0);

    return {
      referral_code: me.referral_code,
      bonus_letter_slots: Math.max(0, Number(me.bonus_letter_slots) || 0),
      referred_by: me.referred_by ?? null,
      total_referred: totalReferred,
      total_plus_days_earned: totalPlusDays,
      next_plus_milestone_progress: totalReferred % 3,
      referrals: list.map((r) => {
        const referredProfile = db.profiles.find((p) => p.id === r.referred_id);
        return {
          id: r.id,
          referred_name: referredProfile?.display_name || 'Teman Dearly',
          status: r.status,
          bonus_slots_awarded: r.bonus_slots_awarded,
          plus_days_awarded: r.plus_days_awarded,
          created_at: r.created_at,
        };
      }),
    };
  },

  async applyReferralCode(code: string): Promise<ApplyReferralResult> {
    const db = await getDb();
    if (!db.currentUserId) throw new Error('Authentication required');
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 4) throw new Error('Kode referral tidak valid.');

    const me = db.profiles.find((p) => p.id === db.currentUserId);
    if (!me) throw new Error('Profil tidak ditemukan.');

    if (!db.referrals) db.referrals = [];

    if (me.referred_by || db.referrals.some((r) => r.referred_id === me.id)) {
      throw new Error('Akun Anda sudah pernah menggunakan kode referral.');
    }

    // Ensure all existing profiles have a referral code before lookup
    let assignedAny = false;
    for (const p of db.profiles) {
      if (!p.referral_code) {
        p.referral_code = generateDemoReferralCode(db);
        assignedAny = true;
      }
    }
    if (assignedAny) saveDb(db);

    const referrer = db.profiles.find((p) => p.referral_code?.toUpperCase() === cleanCode);
    if (!referrer) throw new Error('Kode referral tidak ditemukan.');
    if (referrer.id === me.id) {
      throw new Error('Anda tidak dapat menggunakan kode referral Anda sendiri.');
    }

    const prevCount = db.referrals.filter(
      (r) => r.referrer_id === referrer.id && r.status === 'rewarded'
    ).length;

    let plusDaysAwarded = 0;
    if ((prevCount + 1) % 3 === 0) {
      plusDaysAwarded = 7;
      const premiumPlan = db.plans.find((p) => p.code === 'premium');
      if (premiumPlan) {
        const now = Date.now();
        const existingSub = db.subscriptions.find(
          (s) =>
            s.user_id === referrer.id &&
            s.status === 'active' &&
            s.plan_id === premiumPlan.id &&
            (!s.ends_at || new Date(s.ends_at).getTime() > now)
        );
        if (existingSub && existingSub.ends_at) {
          existingSub.ends_at = new Date(
            new Date(existingSub.ends_at).getTime() + 7 * 24 * 60 * 60 * 1000
          ).toISOString();
        } else if (!existingSub) {
          db.subscriptions.push({
            id: `sub-ref-${Date.now()}`,
            user_id: referrer.id,
            plan_id: premiumPlan.id,
            status: 'active',
            starts_at: new Date(now).toISOString(),
            ends_at: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(now).toISOString(),
          });
        }
      }
    }

    db.referrals.push({
      id: `ref-${Date.now()}`,
      referrer_id: referrer.id,
      referred_id: me.id,
      referral_code: cleanCode,
      status: 'rewarded',
      bonus_slots_awarded: 1,
      plus_days_awarded: plusDaysAwarded,
      created_at: new Date().toISOString(),
    });

    referrer.bonus_letter_slots = Math.min((referrer.bonus_letter_slots ?? 0) + 1, 20);
    referrer.updated_at = new Date().toISOString();

    me.referred_by = referrer.id;
    me.bonus_letter_slots = (me.bonus_letter_slots ?? 0) + 1;
    me.updated_at = new Date().toISOString();

    saveDb(db);

    return {
      success: true,
      referrer_name: referrer.display_name,
      bonus_slots_awarded: 1,
      plus_days_awarded: plusDaysAwarded,
    };
  },
};
