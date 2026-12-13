import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export const getCommunity = createServerFn({ method: 'GET' }).handler(async () => {
 const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
 const client = createClient<Database>(process.env['SUPABASE_URL']!, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input,init) => { const headers = new Headers(init?.headers); if (headers.get('Authorization') === `Bearer ${key}` && key.startsWith('sb_')) headers.delete('Authorization'); headers.set('apikey',key); return fetch(input,{...init,headers}); } } });
 const [people,profiles,stories,venues,rooms] = await Promise.all([
  client.from('demo_profiles').select('*').limit(30), client.from('profiles').select('id,name,age,city,bio,intention,photo,verified').limit(100), client.from('stories').select('*').order('created_at',{ascending:false}).limit(50), client.from('venues').select('*').limit(30), client.from('rooms').select('*').limit(20)
 ]);
 for (const result of [people,profiles,stories,venues,rooms]) if(result.error) throw new Error('No pudimos cargar la comunidad. Intentá nuevamente.');
 return { people: people.data ?? [], profiles: profiles.data ?? [], stories: stories.data ?? [], venues: venues.data ?? [], rooms: rooms.data ?? [] };
});
