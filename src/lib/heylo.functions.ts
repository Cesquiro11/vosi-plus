import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

const emptyCommunity = () => ({
  people: [],
  profiles: [],
  stories: [],
  venues: [],
  rooms: [],
});

export const getCommunity = createServerFn({ method: 'GET' }).handler(async () => {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];

  if (!url || !key) return emptyCommunity();

  try {
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (headers.get('Authorization') === `Bearer ${key}` && key.startsWith('sb_')) {
            headers.delete('Authorization');
          }
          headers.set('apikey', key);
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          return fetch(input, { ...init, headers, signal: controller.signal }).finally(() => {
            clearTimeout(timeout);
          });
        },
      },
    });

    const [people, profiles, stories, venues, rooms] = await Promise.all([
      client.from('demo_profiles').select('*').limit(30),
      client.from('profiles').select('id,name,age,city,bio,intention,photo,verified').limit(100),
      client.from('stories').select('*').order('created_at', { ascending: false }).limit(50),
      client.from('venues').select('*').limit(30),
      client.from('rooms').select('*').limit(20),
    ]);

    return {
      people: people.error ? [] : people.data ?? [],
      profiles: profiles.error ? [] : profiles.data ?? [],
      stories: stories.error ? [] : stories.data ?? [],
      venues: venues.error ? [] : venues.data ?? [],
      rooms: rooms.error ? [] : rooms.data ?? [],
    };
  } catch (error) {
    console.error('[Community] Supabase no disponible; se muestra el estado vacío.', error);
    return emptyCommunity();
  }
});
