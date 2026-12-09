import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const token = body.token || url.searchParams.get('token');
    const eventType = body.eventType;
    if (!token || typeof token !== 'string') {
      return jsonResponse({ error: 'Token is required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const tokenHash = await sha256Hex(token);
    const { data: letter, error } = await adminClient
      .from('letters')
      .select('id, title, recipient_name, content, status, design_config, password_hash, expires_at, max_views, view_count, is_active, music_track_id, published_at, scheduled_at')
      .eq('share_token_hash', tokenHash)
      .single();

    if (error || !letter) {
      return jsonResponse({ error: 'not_found' }, 404);
    }

    if (!letter.is_active || letter.status === 'disabled') {
      return jsonResponse({ error: 'disabled' }, 403);
    }
    if (letter.status === 'draft' || letter.status === 'archived') {
      return jsonResponse({ error: 'unavailable' }, 403);
    }
    if (letter.status === 'scheduled') {
      const scheduledTime = letter.scheduled_at ? new Date(letter.scheduled_at).getTime() : null;
      if (scheduledTime && scheduledTime <= Date.now()) {
        // Auto-publish immediately if due time has passed before cron tick
        const nowIso = new Date().toISOString();
        await adminClient
          .from('letters')
          .update({ status: 'published', published_at: nowIso })
          .eq('id', letter.id)
          .eq('status', 'scheduled');
        letter.status = 'published';
        letter.published_at = nowIso;
      } else if (letter.scheduled_at) {
        return jsonResponse({
          requiresPassword: false,
          isScheduled: true,
          scheduledAt: letter.scheduled_at,
          letterMeta: {
            id: letter.id,
            title: letter.title,
            recipient_name: letter.recipient_name,
            envelopeColor: letter.design_config?.envelopeColor ?? '#8B2E46',
            sealColor: letter.design_config?.sealColor ?? '#C59B48',
          },
        });
      } else {
        return jsonResponse({ error: 'unavailable' }, 403);
      }
    }
    if (letter.status === 'expired' || (letter.expires_at && new Date(letter.expires_at) <= new Date())) {
      return jsonResponse({ error: 'expired' }, 410);
    }
    if (letter.max_views !== null && letter.view_count >= letter.max_views) {
      return jsonResponse({ error: 'max_views_reached' }, 410);
    }

    // Optional lightweight event logging & recipient reactions/replies after opening
    if (eventType === 'envelope_opened' || eventType === 'audio_played' || eventType === 'letter_viewed') {
      await adminClient.from('letter_events').insert({
        letter_id: letter.id,
        event_type: eventType,
        metadata: {},
      });
      return jsonResponse({ ok: true });
    }

    if (eventType === 'recipient_reaction' || eventType === 'recipient_reply') {
      const ALLOWED_EMOJIS = new Set(['❤️', '🥺', '🥰', '🎉', '🙏']);
      const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count } = await adminClient
        .from('letter_events')
        .select('id', { count: 'exact', head: true })
        .eq('letter_id', letter.id)
        .in('event_type', ['recipient_reaction', 'recipient_reply'])
        .gte('created_at', windowStart);

      if ((count ?? 0) >= 12) {
        return jsonResponse({ error: 'too_many_feedback' }, 429);
      }

      const emoji =
        typeof body.emoji === 'string' && ALLOWED_EMOJIS.has(body.emoji) ? body.emoji : null;
      const message =
        typeof body.message === 'string'
          ? body.message.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 280)
          : '';
      const senderName =
        typeof body.senderName === 'string'
          ? body.senderName.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 40)
          : '';

      if (eventType === 'recipient_reaction' && !emoji) {
        return jsonResponse({ error: 'Invalid reaction emoji' }, 400);
      }
      if (eventType === 'recipient_reply' && !message) {
        return jsonResponse({ error: 'Reply message is required' }, 400);
      }

      const { error: fbErr } = await adminClient.from('letter_events').insert({
        letter_id: letter.id,
        event_type: eventType,
        metadata: {
          ...(emoji ? { emoji } : {}),
          ...(message ? { message } : {}),
          ...(senderName ? { sender_name: senderName } : {}),
        },
      });
      if (fbErr) return jsonResponse({ error: fbErr.message }, 500);
      return jsonResponse({ ok: true });
    }

    // If password / riddle protected, DO NOT expose content, media, or consume a view yet
    if (letter.password_hash) {
      const isRiddle =
        letter.design_config?.lockMode === 'riddle' &&
        Boolean(letter.design_config?.riddleQuestion?.trim());
      return jsonResponse({
        requiresPassword: true,
        letterMeta: {
          id: letter.id,
          title: letter.title,
          recipient_name: letter.recipient_name,
          envelopeColor: letter.design_config?.envelopeColor ?? '#8B2E46',
          sealColor: letter.design_config?.sealColor ?? '#C59B48',
          lockMode: isRiddle ? 'riddle' : 'password',
          riddleQuestion: isRiddle ? letter.design_config.riddleQuestion : null,
          riddleHint: isRiddle ? letter.design_config.riddleHint || null : null,
        },
      });
    }

    // Atomic view check & increment
    const { data: viewCheck, error: rpcErr } = await adminClient
      .rpc('consume_letter_view', { p_letter_id: letter.id })
      .single<{ allowed: boolean; new_view_count: number; reason: string | null }>();

    if (rpcErr || !viewCheck?.allowed) {
      return jsonResponse({ error: viewCheck?.reason || 'unavailable' }, 410);
    }

    // Fetch media & generate short-lived signed URLs
    const { data: mediaRows } = await adminClient
      .from('letter_media')
      .select('id, media_type, storage_path, original_filename, mime_type, duration_seconds, sort_order')
      .eq('letter_id', letter.id)
      .order('sort_order', { ascending: true });

    const signedMedia = await Promise.all(
      (mediaRows || []).map(async (m) => {
        const bucket = m.media_type === 'image' ? 'letter-images' : 'letter-audio';
        const { data: signed } = await adminClient.storage
          .from(bucket)
          .createSignedUrl(m.storage_path, 3600);
        return { ...m, signedUrl: signed?.signedUrl ?? null };
      })
    );

    let musicTrack = null;
    if (letter.music_track_id) {
      const { data: track } = await adminClient
        .from('music_tracks')
        .select('id, title, artist, storage_path, duration_seconds')
        .eq('id', letter.music_track_id)
        .single();
      if (track) {
        let signedUrl: string | null = null;
        if (track.storage_path.startsWith('http://') || track.storage_path.startsWith('https://')) {
          signedUrl = track.storage_path;
        } else if (!track.storage_path.startsWith('builtin/')) {
          const { data: signed } = await adminClient.storage
            .from('music-library')
            .createSignedUrl(track.storage_path, 3600);
          signedUrl = signed?.signedUrl ?? null;
        }
        musicTrack = { ...track, signedUrl };
      }
    }

    await adminClient.from('letter_events').insert({
      letter_id: letter.id,
      event_type: 'letter_opened',
      metadata: { view_count: viewCheck.new_view_count },
    });

    return jsonResponse({
      requiresPassword: false,
      letter: {
        id: letter.id,
        title: letter.title,
        recipient_name: letter.recipient_name,
        content: letter.content,
        design_config: letter.design_config,
        published_at: letter.published_at,
        view_count: viewCheck.new_view_count,
        max_views: letter.max_views,
      },
      media: signedMedia,
      musicTrack,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
