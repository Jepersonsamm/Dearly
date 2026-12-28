import {
  ApplyReferralResult,
  Letter,
  LetterDesignConfig,
  LetterEvent,
  LetterMedia,
  LetterTemplate,
  ManualQrisConfig,
  MediaType,
  MusicTrack,
  Payment,
  PlusMaintenanceConfig,
  Profile,
  PublicLetterResponse,
  ReferralSummary,
  Subscription,
  SubscriptionPlan,
} from '@/types';
import { DEFAULT_DESIGN_CONFIG, demoStore } from './demoStore';
import { sanitizeLetterHtml } from './sanitize';
import { isSupabaseConfigured, supabase } from './supabase';

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function extractFunctionError(error: unknown): Promise<string> {
  const errObj = error as { message?: string; context?: Response } | null;
  if (errObj?.context && typeof errObj.context.json === 'function') {
    const body = await errObj.context.json().catch(() => null);
    if (body?.error && typeof body.error === 'string') return body.error;
  }
  return errObj?.message || 'Request failed';
}

export const DEFAULT_PLUS_MAINTENANCE: PlusMaintenanceConfig = {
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

export const DEFAULT_MANUAL_QRIS: ManualQrisConfig = {
  enabled: true,
  qris_image_url: '',
  merchant_name: 'Dearly',
  whatsapp_number: '',
  instructions_id:
    'Scan kode QRIS di atas via e-wallet (GoPay, OVO, DANA, ShopeePay) atau m-banking sesuai nominal, lalu unggah bukti transfer Anda.',
  instructions_en:
    'Scan the QRIS code above using your e-wallet or mobile banking app for the exact amount, then upload your payment proof.',
};

export const api = {
  isDemoMode: !isSupabaseConfigured,

  async getSessionProfile(): Promise<Profile | null> {
    if (!supabase) return demoStore.getSessionProfile();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    if (error || !data) return null;
    return { ...data, email: user.email } as Profile;
  },

  async signIn(email: string, password: string): Promise<Profile> {
    if (!supabase) return demoStore.signIn(email, password);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw new Error(error?.message || 'Login failed');
    const profile = await this.getSessionProfile();
    if (!profile) throw new Error('Profile not found');
    return profile;
  },

  async signUp(email: string, password: string, displayName: string, lang: 'id' | 'en'): Promise<Profile> {
    if (!supabase) return demoStore.signUp(email, password, displayName, lang);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName, preferred_language: lang } },
    });
    if (error || !data.user) throw new Error(error?.message || 'Sign up failed');
    const profile = await this.getSessionProfile();
    return (
      profile ?? {
        id: data.user.id,
        email: data.user.email,
        display_name: displayName,
        avatar_url: null,
        preferred_language: lang,
        role: 'user',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    );
  },

  async requestPasswordReset(email: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
  },

  async updatePassword(newPassword: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  },

  async signOut(): Promise<void> {
    if (!supabase) return demoStore.signOut();
    await supabase.auth.signOut();
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<Profile, 'display_name' | 'preferred_language' | 'avatar_url'>>
  ): Promise<Profile> {
    if (!supabase) return demoStore.updateProfile(userId, patch);
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    const { data: { user } } = await supabase.auth.getUser();
    return { ...data, email: user?.email } as Profile;
  },

  async deleteAccount(userId: string): Promise<void> {
    if (!supabase) return demoStore.deleteAccount(userId);
    const { data, error } = await supabase.functions.invoke('delete-account', {
      body: {},
    });
    if (error) {
      throw new Error(await extractFunctionError(error));
    }
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
    await supabase.auth.signOut();
  },

  async listTemplates(includeInactive = false): Promise<LetterTemplate[]> {
    if (!supabase) return demoStore.listTemplates(includeInactive);
    let q = supabase.from('letter_templates').select('*').order('created_at', { ascending: true });
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as LetterTemplate[];
  },

  async listMusicTracks(includeInactive = false): Promise<MusicTrack[]> {
    if (!supabase) return demoStore.listMusicTracks(includeInactive);
    let q = supabase.from('music_tracks').select('*').order('created_at', { ascending: true });
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as MusicTrack[];
  },

  async listLetters(userId: string): Promise<Letter[]> {
    if (!supabase) return demoStore.listLetters(userId);
    const { data, error } = await supabase
      .from('letters')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Letter[]).map((l) => ({
      ...l,
      has_password: Boolean(l.password_hash),
    }));
  },

  async getLetter(userId: string, letterId: string): Promise<Letter | null> {
    if (!supabase) return demoStore.getLetter(userId, letterId);
    const { data, error } = await supabase
      .from('letters')
      .select('*')
      .eq('id', letterId)
      .eq('user_id', userId)
      .single();
    if (error || !data) return null;
    return { ...(data as Letter), has_password: Boolean(data.password_hash) };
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
    if (!supabase) return demoStore.createLetter(userId, payload);
    const { data, error } = await supabase
      .from('letters')
      .insert({
        user_id: userId,
        template_id: payload.template_id ?? null,
        music_track_id: payload.music_track_id ?? null,
        title: payload.title || 'Surat Tanpa Judul',
        recipient_name: payload.recipient_name || '',
        content: sanitizeLetterHtml(payload.content || ''),
        design_config: payload.design_config,
        status: 'draft',
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Letter;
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
    if (!supabase) return demoStore.updateLetter(userId, letterId, patch);
    const cleanPatch = { ...patch };
    if (cleanPatch.content !== undefined) {
      cleanPatch.content = sanitizeLetterHtml(cleanPatch.content);
    }
    const { data, error } = await supabase
      .from('letters')
      .update(cleanPatch)
      .eq('id', letterId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Letter;
  },

  async deleteLetter(userId: string, letterId: string): Promise<void> {
    if (!supabase) return demoStore.deleteLetter(userId, letterId);

    // Clean up associated storage files before deleting the letter row
    const { data: mediaRows } = await supabase
      .from('letter_media')
      .select('media_type, storage_path')
      .eq('letter_id', letterId);

    if (mediaRows && mediaRows.length > 0) {
      const imagePaths: string[] = [];
      const audioPaths: string[] = [];
      for (const row of mediaRows as Array<{ media_type: MediaType; storage_path: string }>) {
        if (!row.storage_path) continue;
        if (row.media_type === 'image') {
          imagePaths.push(row.storage_path);
        } else {
          audioPaths.push(row.storage_path);
        }
      }
      await Promise.allSettled([
        imagePaths.length > 0 ? supabase.storage.from('letter-images').remove(imagePaths) : Promise.resolve(),
        audioPaths.length > 0 ? supabase.storage.from('letter-audio').remove(audioPaths) : Promise.resolve(),
      ]);
    }

    const { error } = await supabase.from('letters').delete().eq('id', letterId).eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async listLetterMedia(letterId: string): Promise<LetterMedia[]> {
    if (!supabase) return demoStore.listLetterMedia(letterId);
    const { data, error } = await supabase
      .from('letter_media')
      .select('*')
      .eq('letter_id', letterId)
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as LetterMedia[];
    return Promise.all(
      rows.map(async (m) => {
        const bucket = m.media_type === 'image' ? 'letter-images' : 'letter-audio';
        const { data: signed } = await supabase!.storage.from(bucket).createSignedUrl(m.storage_path, 3600);
        return { ...m, signedUrl: signed?.signedUrl ?? null };
      })
    );
  },

  async uploadLetterMedia(
    userId: string,
    letterId: string,
    mediaType: MediaType,
    file: File | Blob,
    filename: string,
    durationSeconds?: number
  ): Promise<LetterMedia> {
    if (!supabase) {
      const dataUrl = await fileToDataUrl(file);
      return demoStore.addLetterMedia(letterId, {
        media_type: mediaType,
        storage_path: dataUrl,
        original_filename: filename,
        mime_type: file.type || (mediaType === 'image' ? 'image/jpeg' : 'audio/webm'),
        file_size: file.size,
        duration_seconds: durationSeconds ?? null,
        sort_order: Date.now(),
        signedUrl: dataUrl,
      });
    }

    const bucket = mediaType === 'image' ? 'letter-images' : 'letter-audio';
    const ext = filename.split('.').pop() || (mediaType === 'image' ? 'jpg' : 'webm');
    const path = `${userId}/${letterId}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (upErr) throw new Error(upErr.message);

    const { data, error } = await supabase
      .from('letter_media')
      .insert({
        letter_id: letterId,
        media_type: mediaType,
        storage_path: path,
        original_filename: filename,
        mime_type: file.type || 'application/octet-stream',
        file_size: file.size,
        duration_seconds: durationSeconds ?? null,
        sort_order: 0,
      })
      .select('*')
      .single();
    if (error) {
      await supabase.storage.from(bucket).remove([path]);
      throw new Error(error.message);
    }
    const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
    return { ...(data as LetterMedia), signedUrl: signed?.signedUrl ?? null };
  },

  async removeLetterMedia(media: LetterMedia): Promise<void> {
    if (!supabase) return demoStore.removeLetterMedia(media.id);
    const bucket = media.media_type === 'image' ? 'letter-images' : 'letter-audio';
    await supabase.storage.from(bucket).remove([media.storage_path]);
    await supabase.from('letter_media').delete().eq('id', media.id);
  },

  async listFavorites(userId: string): Promise<string[]> {
    if (!supabase) return demoStore.listFavorites(userId);
    const { data, error } = await supabase
      .from('letter_favorites')
      .select('letter_id')
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r: { letter_id: string }) => r.letter_id);
  },

  async toggleFavorite(userId: string, letterId: string): Promise<boolean> {
    if (!supabase) return demoStore.toggleFavorite(userId, letterId);
    const { data: existing } = await supabase
      .from('letter_favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('letter_id', letterId)
      .maybeSingle();
    if (existing) {
      await supabase.from('letter_favorites').delete().eq('id', existing.id);
      return false;
    }
    await supabase.from('letter_favorites').insert({ user_id: userId, letter_id: letterId });
    return true;
  },

  async listLetterEvents(letterId: string): Promise<LetterEvent[]> {
    if (!supabase) return demoStore.listLetterEvents(letterId);
    const { data } = await supabase
      .from('letter_events')
      .select('*')
      .eq('letter_id', letterId)
      .order('created_at', { ascending: false });
    return (data ?? []) as LetterEvent[];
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
    if (!supabase) return demoStore.publishLetter(userId, params);
    const { data, error } = await supabase.functions.invoke('publish-letter', {
      body: params,
    });
    if (error) throw new Error(await extractFunctionError(error));
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
    return data as { letter: Letter; shareToken: string };
  },

  async getPublicLetter(token: string): Promise<PublicLetterResponse> {
    if (!supabase) return demoStore.getPublicLetter(token);
    if (token === 'demo-love-letter') {
      try {
        const { data, error } = await supabase.functions.invoke('get-public-letter', {
          body: { token },
        });
        if (!error && data && !(data as { error?: string }).error) {
          return data as PublicLetterResponse;
        }
      } catch {
        // Fallback to built-in landing showcase letter when running against live Supabase
      }
      return {
        requiresPassword: false,
        letter: {
          id: 'showcase-demo-letter',
          title: 'Untuk Sore yang Selalu Kutunggu',
          recipient_name: 'Madeline',
          content:
            '<p>Halo Madeline,</p><p>Terima kasih sudah menjadi alasan kenapa hari-hari biasa terasa seperti sesuatu yang patut dirayakan. Kadang hal-hal kecil—seperti secangkir kopi hangat dan obrolan singkat sebelum malam—justru yang paling ingin aku simpan lama.</p><blockquote><em>"A little letter, a lot of feelings."</em></blockquote><p>Semoga surat kecil ini membuatmu tersenyum hari ini, sama seperti caramu membuatku merasa pulang.</p>',
          design_config: { ...DEFAULT_DESIGN_CONFIG, signature: 'Dengan hangat, Samuel' },
          published_at: new Date().toISOString(),
          view_count: 1,
          max_views: null,
        },
        media: [],
        musicTrack: {
          id: 'trk-piano-rain',
          title: 'Letters in Rain (Piano)',
          artist: 'Dearly Studio',
          storage_path: 'builtin/piano-rain',
          duration_seconds: 120,
          is_premium: false,
          is_active: true,
          created_at: new Date().toISOString(),
        },
      };
    }

    const { data, error } = await supabase.functions.invoke('get-public-letter', {
      body: { token },
    });
    if (error) throw new Error(await extractFunctionError(error));
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
    return data as PublicLetterResponse;
  },

  async unlockPublicLetter(token: string, password: string): Promise<PublicLetterResponse> {
    if (!supabase) return demoStore.unlockPublicLetter(token, password);
    const { data, error } = await supabase.functions.invoke('unlock-letter', {
      body: { token, password },
    });
    if (error) throw new Error(await extractFunctionError(error));
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
    return data as PublicLetterResponse;
  },

  async logPublicEvent(
    token: string,
    eventType: 'envelope_opened' | 'audio_played' | 'letter_viewed'
  ): Promise<void> {
    if (!supabase) return demoStore.logPublicEvent(token, eventType);
    if (token === 'demo-love-letter') return;
    await supabase.functions.invoke('get-public-letter', {
      body: { token, eventType },
    }).catch(() => {});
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
    if (!supabase) return demoStore.sendRecipientFeedback(token, payload);
    if (token === 'demo-love-letter') return;
    const { data, error } = await supabase.functions.invoke('get-public-letter', {
      body: {
        token,
        eventType: payload.type,
        emoji: payload.emoji,
        message: payload.message,
        senderName: payload.senderName,
      },
    });
    if (error) throw new Error(await extractFunctionError(error));
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
  },

  async listPlans(): Promise<SubscriptionPlan[]> {
    if (!supabase) return demoStore.listPlans();
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as SubscriptionPlan[];
  },

  async getUserSubscription(userId: string): Promise<Subscription | null> {
    if (!supabase) return demoStore.getUserSubscription(userId);
    const { data } = await supabase
      .from('subscriptions')
      .select('*, plan:subscription_plans(*)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    const sub = (data as Subscription) ?? null;
    if (!sub) return null;
    if (sub.ends_at && new Date(sub.ends_at).getTime() <= Date.now()) return null;
    return sub;
  },

  async simulateUpgradePremium(userId: string): Promise<Subscription | null> {
    if (!supabase) return demoStore.simulateUpgradePremium(userId);
    throw new Error('Gunakan checkout Midtrans untuk mengaktifkan Dearly Plus.');
  },

  async createMidtransCheckout(planCode = 'premium'): Promise<{
    orderId: string;
    token: string;
    redirectUrl: string;
    clientKey: string | null;
    isProduction: boolean;
    amount: number;
    currency: string;
  }> {
    if (!supabase) {
      throw new Error('Demo Mode tidak menggunakan Midtrans.');
    }
    const { data, error } = await supabase.functions.invoke('create-payment', {
      body: { planCode },
    });
    if (error) {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const body = await ctx.json().catch(() => null);
        if (body?.error) throw new Error(body.error);
      }
      throw new Error(error.message);
    }
    if ((data as { error?: string })?.error) {
      throw new Error((data as { error: string }).error);
    }
    return data as {
      orderId: string;
      token: string;
      redirectUrl: string;
      clientKey: string | null;
      isProduction: boolean;
      amount: number;
      currency: string;
    };
  },

  async verifyMidtransPayment(orderId: string): Promise<{
    status: string;
    subscriptionId?: string | null;
    midtransStatus?: string;
  }> {
    if (!supabase) return { status: 'paid' };
    const { data, error } = await supabase.functions.invoke('create-payment', {
      body: { action: 'verify', orderId },
    });
    if (error) {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const body = await ctx.json().catch(() => null);
        if (body?.error) throw new Error(body.error);
      }
      throw new Error(error.message);
    }
    return data as { status: string; subscriptionId?: string | null; midtransStatus?: string };
  },

  async listUserPayments(userId: string): Promise<Payment[]> {
    if (!supabase) return demoStore.listUserPayments(userId);
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Payment[];
  },

  async submitManualQrisPayment(
    userId: string,
    params: { file: File; senderName?: string; note?: string }
  ): Promise<Payment> {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(params.file.type)) {
      throw new Error('Format bukti pembayaran harus JPG, PNG, atau WEBP.');
    }
    if (params.file.size > 5 * 1024 * 1024) {
      throw new Error('Ukuran gambar bukti maksimal 5 MB.');
    }
    if (!supabase) {
      const proofDataUrl = await fileToDataUrl(params.file);
      return demoStore.submitManualQrisPayment(userId, {
        proofDataUrl,
        senderName: params.senderName,
        note: params.note,
      });
    }

    const ext = params.file.name.split('.').pop()?.toLowerCase() || 'png';
    const storagePath = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('payment-proofs')
      .upload(storagePath, params.file, { contentType: params.file.type, upsert: false });
    if (uploadErr) throw new Error(uploadErr.message);

    try {
      const { data: plan, error: planErr } = await supabase
        .from('subscription_plans')
        .select('price, currency')
        .eq('code', 'premium')
        .single();
      if (planErr || !plan) throw new Error('Paket Dearly Plus tidak ditemukan.');

      const reference = `QRIS-${Date.now().toString(36).toUpperCase()}`;
      const { data, error } = await supabase
        .from('payments')
        .insert({
          user_id: userId,
          subscription_id: null,
          provider: 'qris_manual',
          provider_reference: reference,
          amount: plan.price,
          currency: plan.currency || 'IDR',
          status: 'pending',
          paid_at: null,
          proof_path: storagePath,
          sender_name: params.senderName?.trim() || null,
          note: params.note?.trim() || null,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data as Payment;
    } catch (err) {
      await supabase.storage.from('payment-proofs').remove([storagePath]).catch(() => {});
      throw err;
    }
  },

  async getPaymentProofUrl(proofPath: string): Promise<string | null> {
    if (!proofPath) return null;
    if (proofPath.startsWith('data:') || proofPath.startsWith('http://') || proofPath.startsWith('https://')) {
      return proofPath;
    }
    if (!supabase) return null;
    const { data, error } = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(proofPath, 3600);
    if (error) throw new Error(error.message);
    return data?.signedUrl ?? null;
  },

  async adminGrantUserPlus(userId: string, days = 30): Promise<Subscription> {
    if (!supabase) return demoStore.adminGrantUserPlus(userId, days);
    const { data: plan, error: planErr } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('code', 'premium')
      .single();
    if (planErr || !plan) throw new Error('Paket Dearly Plus tidak ditemukan.');

    const now = new Date();
    const { data: currentActive } = await supabase
      .from('subscriptions')
      .select('id, ends_at')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('ends_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const currentEndsAtMs = currentActive?.ends_at
      ? new Date(currentActive.ends_at).getTime()
      : 0;
    const baseMs = currentEndsAtMs > now.getTime() ? currentEndsAtMs : now.getTime();
    const endsAt = new Date(baseMs + days * 24 * 60 * 60 * 1000);

    await supabase
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('user_id', userId)
      .eq('status', 'active');

    const { data: sub, error: subErr } = await supabase
      .from('subscriptions')
      .insert({
        user_id: userId,
        plan_id: plan.id,
        status: 'active',
        starts_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
      })
      .select('*, plan:subscription_plans(*)')
      .single();
    if (subErr || !sub) throw new Error(subErr?.message || 'Gagal mengaktifkan Dearly Plus.');
    return sub as Subscription;
  },

  async adminRevokeUserPlus(userId: string): Promise<void> {
    if (!supabase) return demoStore.adminRevokeUserPlus(userId);
    const { error } = await supabase
      .from('subscriptions')
      .update({ status: 'canceled', ends_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('status', 'active');
    if (error) throw new Error(error.message);
  },

  async adminApproveManualPayment(
    paymentId: string,
    adminUserId: string,
    days = 30
  ): Promise<Payment> {
    if (!supabase) return demoStore.adminApproveManualPayment(paymentId, adminUserId, days);
    const { data: existing, error: findErr } = await supabase
      .from('payments')
      .select('*')
      .eq('id', paymentId)
      .single();
    if (findErr || !existing) throw new Error('Data pembayaran tidak ditemukan.');
    if (existing.status === 'paid') return existing as Payment;

    const sub = await this.adminGrantUserPlus(existing.user_id, days);
    const nowIso = new Date().toISOString();
    const { data: updated, error: updErr } = await supabase
      .from('payments')
      .update({
        status: 'paid',
        subscription_id: sub.id,
        paid_at: nowIso,
        reviewed_at: nowIso,
        reviewed_by: adminUserId,
      })
      .eq('id', paymentId)
      .select('*')
      .single();
    if (updErr || !updated) throw new Error(updErr?.message || 'Gagal memperbarui status pembayaran.');
    return updated as Payment;
  },

  async adminRejectManualPayment(
    paymentId: string,
    adminUserId: string,
    reason?: string
  ): Promise<Payment> {
    if (!supabase) return demoStore.adminRejectManualPayment(paymentId, adminUserId, reason);
    const nowIso = new Date().toISOString();
    const patch: Record<string, unknown> = {
      status: 'failed',
      reviewed_at: nowIso,
      reviewed_by: adminUserId,
    };
    if (reason && reason.trim()) {
      patch.note = reason.trim();
    }
    const { data: updated, error } = await supabase
      .from('payments')
      .update(patch)
      .eq('id', paymentId)
      .select('*')
      .single();
    if (error || !updated) throw new Error(error?.message || 'Gagal menolak pembayaran.');
    return updated as Payment;
  },

  async adminGetOverview() {
    if (!supabase) return demoStore.adminGetOverview();
    const [profiles, templates, musicTracks, letters, payments, subscriptions, plans] =
      await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('letter_templates').select('*').order('created_at', { ascending: true }),
        supabase.from('music_tracks').select('*').order('created_at', { ascending: true }),
        supabase.from('letters').select('*').order('created_at', { ascending: false }),
        supabase.from('payments').select('*').order('created_at', { ascending: false }),
        supabase.from('subscriptions').select('*'),
        supabase.from('subscription_plans').select('*'),
      ]);
    return {
      profiles: (profiles.data ?? []) as Profile[],
      templates: (templates.data ?? []) as LetterTemplate[],
      musicTracks: (musicTracks.data ?? []) as MusicTrack[],
      letters: (letters.data ?? []) as Letter[],
      payments: (payments.data ?? []) as Payment[],
      subscriptions: (subscriptions.data ?? []) as Subscription[],
      plans: (plans.data ?? []) as SubscriptionPlan[],
    };
  },

  async adminToggleTemplate(id: string, is_active: boolean) {
    if (!supabase) return demoStore.adminToggleTemplate(id, is_active);
    const { error } = await supabase.from('letter_templates').update({ is_active }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async adminCreateTemplate(tpl: Omit<LetterTemplate, 'id' | 'created_at'>) {
    if (!supabase) return demoStore.adminCreateTemplate(tpl);
    const { error } = await supabase.from('letter_templates').insert(tpl);
    if (error) throw new Error(error.message);
  },

  async adminUpdateTemplate(
    id: string,
    patch: Partial<Pick<LetterTemplate, 'name' | 'description' | 'category' | 'is_premium' | 'is_active'>>
  ): Promise<LetterTemplate> {
    if (!supabase) return demoStore.adminUpdateTemplate(id, patch);
    const { data, error } = await supabase
      .from('letter_templates')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as LetterTemplate;
  },

  async adminDeleteTemplate(id: string) {
    if (!supabase) return demoStore.adminDeleteTemplate(id);
    const { error } = await supabase.from('letter_templates').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async adminUploadMusicFile(file: File): Promise<string> {
    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav'];
    if (file.type && !allowedTypes.includes(file.type)) {
      throw new Error('Format audio harus MP3, OGG, atau WAV.');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('Ukuran file audio maksimal 20 MB.');
    }
    if (!supabase) {
      return fileToDataUrl(file);
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || 'mp3';
    const path = `tracks/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('music-library').upload(path, file, {
      contentType: file.type || 'audio/mpeg',
      upsert: false,
    });
    if (error) throw new Error(error.message);
    return path;
  },

  async adminRemoveMusicFile(storagePath: string): Promise<void> {
    if (
      !supabase ||
      !storagePath ||
      storagePath.startsWith('builtin/') ||
      storagePath.startsWith('data:') ||
      storagePath.startsWith('http')
    ) {
      return;
    }
    await supabase.storage.from('music-library').remove([storagePath]);
  },

  async getMusicPreviewUrl(storagePath: string): Promise<string | null> {
    if (!storagePath || storagePath.startsWith('builtin/')) return null;
    if (storagePath.startsWith('data:') || storagePath.startsWith('http')) {
      return storagePath;
    }
    if (!supabase) return null;
    const { data, error } = await supabase.storage
      .from('music-library')
      .createSignedUrl(storagePath, 3600);
    if (error) throw new Error(error.message);
    return data?.signedUrl ?? null;
  },

  async adminCreateMusic(track: Omit<MusicTrack, 'id' | 'created_at'>): Promise<MusicTrack> {
    if (!supabase) return demoStore.adminCreateMusic(track);
    const { data, error } = await supabase
      .from('music_tracks')
      .insert(track)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as MusicTrack;
  },

  async adminUpdateMusic(
    id: string,
    patch: Partial<
      Pick<MusicTrack, 'title' | 'artist' | 'storage_path' | 'duration_seconds' | 'is_premium' | 'is_active'>
    >
  ): Promise<MusicTrack> {
    if (!supabase) return demoStore.adminUpdateMusic(id, patch);
    const { data, error } = await supabase
      .from('music_tracks')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as MusicTrack;
  },

  async adminDeleteMusic(id: string, storagePath?: string): Promise<void> {
    if (!supabase) return demoStore.adminDeleteMusic(id);
    const { error } = await supabase.from('music_tracks').delete().eq('id', id);
    if (error) throw new Error(error.message);
    if (storagePath) {
      await this.adminRemoveMusicFile(storagePath);
    }
  },

  async adminToggleMusic(id: string, is_active: boolean) {
    if (!supabase) return demoStore.adminToggleMusic(id, is_active);
    const { error } = await supabase.from('music_tracks').update({ is_active }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async adminDisableLetter(id: string, is_active: boolean) {
    if (!supabase) return demoStore.adminDisableLetter(id, is_active);
    const { error } = await supabase
      .from('letters')
      .update({ is_active, status: is_active ? 'published' : 'disabled' })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  async getPlusMaintenance(): Promise<PlusMaintenanceConfig> {
    if (!supabase) return demoStore.getPlusMaintenance();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'plus_maintenance')
      .maybeSingle();
    if (error || !data?.value) return DEFAULT_PLUS_MAINTENANCE;
    return {
      ...DEFAULT_PLUS_MAINTENANCE,
      ...(data.value as Partial<PlusMaintenanceConfig>),
    };
  },

  async adminUpdatePlusMaintenance(config: PlusMaintenanceConfig): Promise<PlusMaintenanceConfig> {
    if (!supabase) return demoStore.adminUpdatePlusMaintenance(config);
    const { data, error } = await supabase
      .from('platform_settings')
      .upsert(
        {
          key: 'plus_maintenance',
          value: config,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )
      .select('value')
      .single();
    if (error) throw new Error(error.message);
    return {
      ...DEFAULT_PLUS_MAINTENANCE,
      ...((data?.value as Partial<PlusMaintenanceConfig>) ?? config),
    };
  },

  async getManualQrisConfig(): Promise<ManualQrisConfig> {
    if (!supabase) return demoStore.getManualQrisConfig();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'manual_qris')
      .maybeSingle();
    if (error || !data?.value) return DEFAULT_MANUAL_QRIS;
    return {
      ...DEFAULT_MANUAL_QRIS,
      ...(data.value as Partial<ManualQrisConfig>),
    };
  },

  async adminUploadQrisImage(file: File): Promise<string> {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(file.type)) {
      throw new Error('Format gambar QRIS harus PNG, JPG, atau WEBP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Ukuran gambar QRIS maksimal 5 MB.');
    }
    if (!supabase) return fileToDataUrl(file);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `qris/qris-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('template-assets')
      .upload(path, file, { contentType: file.type, upsert: true });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('template-assets').getPublicUrl(path);
    return data.publicUrl;
  },

  async adminUpdateManualQrisConfig(config: ManualQrisConfig): Promise<ManualQrisConfig> {
    if (!supabase) return demoStore.adminUpdateManualQrisConfig(config);
    const { data, error } = await supabase
      .from('platform_settings')
      .upsert(
        {
          key: 'manual_qris',
          value: config,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )
      .select('value')
      .single();
    if (error) throw new Error(error.message);
    return {
      ...DEFAULT_MANUAL_QRIS,
      ...((data?.value as Partial<ManualQrisConfig>) ?? config),
    };
  },

  async getMyReferralSummary(): Promise<ReferralSummary> {
    if (!supabase) return demoStore.getMyReferralSummary();
    const { data, error } = await supabase.rpc('get_my_referral_summary');
    if (error) throw new Error(error.message);
    return data as ReferralSummary;
  },

  async applyReferralCode(code: string): Promise<ApplyReferralResult> {
    if (!supabase) return demoStore.applyReferralCode(code);
    const { data, error } = await supabase.rpc('apply_referral_code', {
      p_code: code.trim().toUpperCase(),
    });
    if (error) throw new Error(error.message);
    return data as ApplyReferralResult;
  },
};
