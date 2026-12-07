import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex, verifyPassword } from '../_shared/crypto.ts';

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
      .select('id, title, recipient_name, content, status, design_config, password_hash, expires_at, max_views, is_active, music_track_id, published_at')
      .eq('share_token_hash', tokenHash)
      .single();

    if (error || !letter) return jsonResponse({ error: 'not_found' }, 404);
    if (!letter.password_hash) return jsonResponse({ error: 'not_password_protected' }, 400);

    const valid = await verifyPassword(String(password), letter.password_hash);
    if (!valid) {
      return jsonResponse({ error: 'invalid_password' }, 401);
    }

    const { data: viewCheck, error: rpcErr } = await adminClient
      .rpc('consume_letter_view', { p_letter_id: letter.id })
      .single();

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
        if (!track.storage_path.startsWith('builtin/')) {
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
