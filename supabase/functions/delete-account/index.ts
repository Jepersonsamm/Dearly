import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/crypto.ts';

async function collectBucketPathsForUser(
  adminClient: SupabaseClient,
  bucket: string,
  userId: string
): Promise<string[]> {
  const paths: string[] = [];
  const { data: folders, error } = await adminClient.storage.from(bucket).list(userId, {
    limit: 1000,
  });
  if (error || !folders) return paths;

  for (const entry of folders) {
    const entryPath = `${userId}/${entry.name}`;
    if (entry.id) {
      paths.push(entryPath);
    } else {
      const { data: nested } = await adminClient.storage.from(bucket).list(entryPath, {
        limit: 1000,
      });
      for (const file of nested ?? []) {
        if (file.id) {
          paths.push(`${entryPath}/${file.name}`);
        }
      }
    }
  }
  return paths;
}

async function removePathsInChunks(
  adminClient: SupabaseClient,
  bucket: string,
  paths: string[]
) {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  for (let i = 0; i < unique.length; i += 100) {
    const batch = unique.slice(i, i + 100);
    await adminClient.storage.from(bucket).remove(batch);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const adminClient = createClient(supabaseUrl, serviceKey);

    // Collect media paths referenced in DB and stored under <userId>/ in buckets
    const { data: userLetters } = await adminClient
      .from('letters')
      .select('id')
      .eq('user_id', user.id);

    const letterIds = (userLetters ?? []).map((l) => l.id as string);
    const dbImagePaths: string[] = [];
    const dbAudioPaths: string[] = [];

    if (letterIds.length > 0) {
      const { data: mediaRows } = await adminClient
        .from('letter_media')
        .select('media_type, storage_path')
        .in('letter_id', letterIds);

      for (const row of mediaRows ?? []) {
        if (row.media_type === 'image') {
          dbImagePaths.push(row.storage_path);
        } else {
          dbAudioPaths.push(row.storage_path);
        }
      }
    }

    const [bucketImagePaths, bucketAudioPaths] = await Promise.all([
      collectBucketPathsForUser(adminClient, 'letter-images', user.id),
      collectBucketPathsForUser(adminClient, 'letter-audio', user.id),
    ]);

    await Promise.all([
      removePathsInChunks(adminClient, 'letter-images', [...dbImagePaths, ...bucketImagePaths]),
      removePathsInChunks(adminClient, 'letter-audio', [...dbAudioPaths, ...bucketAudioPaths]),
    ]);

    // Remove dependent records before deleting auth user
    await adminClient.from('letter_favorites').delete().eq('user_id', user.id);
    await adminClient.from('letters').delete().eq('user_id', user.id);
    await adminClient.from('payments').delete().eq('user_id', user.id);
    await adminClient.from('subscriptions').delete().eq('user_id', user.id);
    await adminClient.from('profiles').delete().eq('id', user.id);

    const { error: deleteAuthErr } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteAuthErr) {
      return jsonResponse({ error: deleteAuthErr.message }, 500);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
