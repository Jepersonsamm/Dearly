import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex, verifyPassword } from '../_shared/crypto.ts';

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttemptsByKey = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || 'unknown';
}

function pruneAndCountMemoryFailures(key: string, now: number): number {
  const recent = (failedAttemptsByKey.get(key) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length > 0) {
    failedAttemptsByKey.set(key, recent);
  } else {
    failedAttemptsByKey.delete(key);
  }
  return recent.length;
}

function recordMemoryFailure(key: string, now: number): void {
  const recent = (failedAttemptsByKey.get(key) ?? []).filter((ts) => now - ts < WINDOW_MS);
  recent.push(now);
  failedAttemptsByKey.set(key, recent);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const { token, password } = await req.json();
    if (!token || !password) {
      return jsonResponse({ error: 'Token and password are required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const tokenHash = await sha256Hex(token);
    const { data: letter, error } = await adminClient
      .from('letters')
      .select('id, title, recipient_name, content, status, design_config, password_hash, expires_at, max_views, view_count, is_active, music_track_id, published_at')
      .eq('share_token_hash', tokenHash)
      .single();

    if (error || !letter) return jsonResponse({ error: 'not_found' }, 404);

    // Validate letter availability BEFORE checking password to avoid leaking password validity
    if (!letter.is_active || letter.status === 'disabled') {
      return jsonResponse({ error: 'disabled' }, 403);
    }
    if (letter.status === 'draft' || letter.status === 'scheduled' || letter.status === 'archived') {
      return jsonResponse({ error: 'unavailable' }, 403);
    }
    if (letter.status === 'expired' || (letter.expires_at && new Date(letter.expires_at) <= new Date())) {
      return jsonResponse({ error: 'expired' }, 410);
    }
    if (letter.max_views !== null && letter.view_count >= letter.max_views) {
      return jsonResponse({ error: 'max_views_reached' }, 410);
    }
    if (!letter.password_hash) return jsonResponse({ error: 'not_password_protected' }, 400);

    const now = Date.now();
    const ipHash = await sha256Hex(getClientIp(req));
    const rateKey = `${letter.id}:${ipHash}`;

    // Check in-memory and DB-backed failed attempts within sliding 15-minute window
    const memCount = pruneAndCountMemoryFailures(rateKey, now);
    const windowStartIso = new Date(now - WINDOW_MS).toISOString();
    const { count: dbFailedCount } = await adminClient
      .from('letter_events')
      .select('id', { count: 'exact', head: true })
      .eq('letter_id', letter.id)
      .eq('event_type', 'password_failed')
      .gte('created_at', windowStartIso);

    if (memCount >= MAX_FAILED_ATTEMPTS || (dbFailedCount ?? 0) >= MAX_FAILED_ATTEMPTS) {
      return jsonResponse({ error: 'too_many_attempts' }, 429);
    }

    const candidateSecret =
      letter.design_config?.lockMode === 'riddle'
        ? String(password).trim().toLowerCase()
        : String(password);
    const valid = await verifyPassword(candidateSecret, letter.password_hash);
    if (!valid) {
      recordMemoryFailure(rateKey, now);
      // Best-effort DB audit (silently ignored if migration adding password_failed is not yet applied)
      await adminClient.from('letter_events').insert({
        letter_id: letter.id,
        event_type: 'password_failed',
        metadata: { ip_hash: ipHash.slice(0, 16) },
      });
      return jsonResponse({ error: 'invalid_password' }, 401);
    }

    failedAttemptsByKey.delete(rateKey);

    const { data: viewCheck, error: rpcErr } = await adminClient
      .rpc('consume_letter_view', { p_letter_id: letter.id })
      .single<{ allowed: boolean; new_view_count: number; reason: string | null }>();

    if (rpcErr || !viewCheck?.allowed) {
      return jsonResponse({ error: viewCheck?.reason || 'unavailable' }, 410);
    }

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
      metadata: { unlocked: true, view_count: viewCheck.new_view_count },
    });

    return jsonResponse({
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
