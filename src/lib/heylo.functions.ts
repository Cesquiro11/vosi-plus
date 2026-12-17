import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';

export type EffectiveUserIdentity =
  | { type: 'avatar'; value: string }
  | { type: 'photo'; value: string }
  | null;

type IdentityProfile = {
  avatar?: string | null;
  avatar_url?: string | null;
  photo?: string | null;
  photo_url?: string | null;
};

export function getEffectiveUserIdentity(profile: IdentityProfile): EffectiveUserIdentity {
  const selectedAvatar =
    typeof profile.avatar === 'string' ? profile.avatar : profile.avatar_url ?? '';

  if (selectedAvatar) {
    if (selectedAvatar.startsWith('data:image/svg+xml')) {
      try {
        const encodedSvg = selectedAvatar.slice(selectedAvatar.indexOf(',') + 1);
        const svg = decodeURIComponent(encodedSvg);
        const emoji = svg.match(/<text\b[^>]*>([\s\S]*?)<\/text>/)?.[1];
        if (emoji) return { type: 'avatar', value: emoji };
      } catch {
        return { type: 'avatar', value: selectedAvatar };
      }
    } else {
      return { type: 'avatar', value: selectedAvatar };
    }
  }

  const photo = profile.photo_url || profile.photo;
  return photo ? { type: 'photo', value: photo } : null;
}

export function orderMessagesChronologically<T extends { created_at?: string | null }>(messages: T[]): T[] {
  return messages
    .map((message, index) => ({ message, index, timestamp: Date.parse(message.created_at ?? '') }))
    .sort((left, right) => {
      const leftHasTimestamp = Number.isFinite(left.timestamp);
      const rightHasTimestamp = Number.isFinite(right.timestamp);
      if (leftHasTimestamp && rightHasTimestamp) {
        return left.timestamp - right.timestamp || left.index - right.index;
      }
      if (leftHasTimestamp) return 1;
      if (rightHasTimestamp) return -1;
      return left.index - right.index;
    })
    .map(({ message }) => message);
}

export async function deleteRoomMessage(messageId: string, userId: string) {
  const { error } = await supabase
    .from('room_messages')
    .delete()
    .eq('id', messageId)
    .eq('user_id', userId);
  if (error) throw error;
}

export function getVosiRegistrationFields(birthDate:string,avatar:string){
  const birth = new Date(`${birthDate}T12:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if(today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  const ageGroup = age <= 35 ? 'young' : age <= 50 ? 'middle' : 'senior';
  return { age, ageGroup, avatar };
}

const fixedRooms = [
  { id: 'fixed-cafe', name: '☕ Café y charla libre', description: 'Charlas abiertas para conocerse sin apuro.', age_group: null, emoji: '☕', demo_members: 0 },
  { id: 'fixed-salidas', name: '🧭 ¿Qué sale hoy? (Salidas y planes)', description: 'Ideas de actividades y planes para compartir.', age_group: null, emoji: '🧭', demo_members: 0 },
  { id: 'fixed-historias', name: '💬 Historias y anécdotas', description: 'Un espacio amable para escuchar y acompañar.', age_group: null, emoji: '💬', demo_members: 0 },
  { id: 'fixed-musica', name: '🎶 Música, recuerdos y recomendaciones', description: 'Canciones, recuerdos y recomendaciones para compartir.', age_group: null, emoji: '🎶', demo_members: 0 },
  { id: 'fixed-18-35', name: '18 a 35 años', description: 'Sala habilitada para usuarios de 18 a 35 años.', age_group: 'young', emoji: '18', demo_members: 0 },
  { id: 'fixed-35-50', name: '35 a 50 años', description: 'Sala habilitada para usuarios de 35 a 50 años.', age_group: 'middle', emoji: '35', demo_members: 0 },
  { id: 'fixed-50-plus', name: '50 años en adelante', description: 'Sala habilitada para usuarios de 50 años en adelante.', age_group: 'senior', emoji: '50', demo_members: 0 },
];

const emptyCommunity = () => ({
  people: [],
  profiles: [],
  stories: [],
  venues: [],
  rooms: fixedRooms,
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
      client.from('profiles').select('*').limit(100),
      client.from('stories').select('*').order('created_at', { ascending: false }).limit(50),
      client.from('venues').select('*').limit(30),
      client.from('rooms').select('*').limit(20),
    ]);

    const remoteRooms = rooms.error ? [] : rooms.data ?? [];
    const fixedIds = new Set(fixedRooms.map((room) => room.id));
    return {
      people: people.error ? [] : people.data ?? [],
      profiles: profiles.error ? [] : profiles.data ?? [],
      stories: stories.error ? [] : stories.data ?? [],
      venues: venues.error ? [] : venues.data ?? [],
      rooms: [...fixedRooms, ...remoteRooms.filter((room) => !fixedIds.has(room.id))],
    };
  } catch (error) {
    console.error('[Community] Supabase no disponible; se muestra el estado vacío.', error);
    return emptyCommunity();
  }
});

