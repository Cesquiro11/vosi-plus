-- Base completa de Vosi+
-- Ejecutar una sola vez en Supabase SQL Editor.
-- Usa IF NOT EXISTS para no destruir datos existentes.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Nueva amistad',
  city text not null default '',
  bio text not null default '',
  intention text not null default 'Amistad',
  photo text,
  age integer,
  verified boolean not null default false
);

create table if not exists public.registrations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date not null,
  accepted_at timestamptz not null default now()
);

create table if not exists public.suspensions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  suspended_at timestamptz not null default now()
);

create table if not exists public.demo_profiles (
  id text primary key,
  name text not null,
  age integer not null,
  city text not null,
  bio text not null,
  intention text not null,
  photo text not null,
  verified boolean not null default false
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  demo_profile_id text references public.demo_profiles(id),
  body text not null check (char_length(body) between 1 and 3000),
  tag text not null default 'Charla',
  image text,
  created_at timestamptz not null default now(),
  demo_likes integer not null default 0,
  demo_comments integer not null default 0
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.reactions (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (story_id, user_id)
);

create table if not exists public.rooms (
  id text primary key,
  name text not null,
  description text not null,
  age_group text,
  emoji text not null,
  demo_members integer not null default 0
);

create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.rooms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  demo_profile_id text references public.demo_profiles(id),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  photo_path text,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id),
  check (body <> '' or photo_path is not null)
);

create table if not exists public.blocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  primary key (user_id, blocked_id),
  check (user_id <> blocked_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  message_id uuid,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_id)
);

create table if not exists public.venues (
  id text primary key,
  name text not null,
  address text not null,
  city text not null,
  province text not null default '',
  description text not null,
  image text not null,
  discount text not null,
  category text not null,
  owner_id uuid references auth.users(id) on delete cascade,
  status text not null default 'pendiente',
  fecha_inicio date,
  fecha_fin date,
  plan text,
  payment_mode text,
  views integer not null default 0,
  redemptions integer not null default 0
);

alter table public.venues
  drop constraint if exists venues_status_check,
  add constraint venues_status_check
  check (status in ('pendiente', 'activo', 'pausado'));

alter table public.reports
  drop constraint if exists reports_reason_check,
  add constraint reports_reason_check
  check (reason in (
    'Falta de respeto / Discriminación',
    'Imagen prohibida o íntima',
    'Menor de edad',
    'Spam'
  ));

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  venue_id text not null references public.venues(id) on delete cascade,
  code text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_at timestamptz not null default now(),
  unique (user_id, venue_id)
);

create index if not exists stories_created_idx on public.stories(created_at desc);
create index if not exists stories_user_idx on public.stories(user_id, created_at desc);
create index if not exists comments_story_idx on public.comments(story_id, created_at);
create index if not exists room_messages_room_idx on public.room_messages(room_id, created_at);
create index if not exists direct_sender_idx on public.direct_messages(sender_id, recipient_id, created_at);
create index if not exists direct_recipient_idx on public.direct_messages(recipient_id, created_at);
create index if not exists reports_target_idx on public.reports(target_id);
create index if not exists venues_status_city_idx on public.venues(status, province, city);

create or replace function public.heylo_active()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.registrations where user_id = auth.uid())
     and not exists(select 1 from public.suspensions where user_id = auth.uid());
$$;

create or replace function public.heylo_age_group()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when extract(year from age(current_date, birth_date)) <= 35 then 'young'
    when extract(year from age(current_date, birth_date)) <= 50 then 'middle'
    else 'senior'
  end
  from public.registrations
  where user_id = auth.uid();
$$;

create or replace function public.heylo_blocked(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(
    select 1
    from public.blocks
    where (user_id = auth.uid() and blocked_id = other)
       or (user_id = other and blocked_id = auth.uid())
  );
$$;

create or replace function public.heylo_photos_allowed(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() in (a, b)
     and (select count(*) from public.direct_messages
          where sender_id = a and recipient_id = b and photo_path is null) >= 5
     and (select count(*) from public.direct_messages
          where sender_id = b and recipient_id = a and photo_path is null) >= 5;
$$;

create or replace function public.is_vosi_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
     and coalesce((auth.jwt() -> 'app_metadata' ->> 'admin')::boolean, false);
$$;

create or replace function public.create_heylo_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), 'Nueva amistad'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_heylo_profile on auth.users;
create trigger create_heylo_profile
after insert on auth.users
for each row execute function public.create_heylo_profile();

revoke all on function public.heylo_active(), public.heylo_age_group(),
  public.heylo_blocked(uuid), public.heylo_photos_allowed(uuid, uuid),
  public.is_vosi_admin() from public, anon;

grant execute on function public.heylo_active(), public.heylo_age_group(),
  public.heylo_blocked(uuid), public.heylo_photos_allowed(uuid, uuid),
  public.is_vosi_admin() to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.registrations enable row level security;
alter table public.suspensions enable row level security;
alter table public.demo_profiles enable row level security;
alter table public.stories enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.rooms enable row level security;
alter table public.room_messages enable row level security;
alter table public.direct_messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.venues enable row level security;
alter table public.coupon_redemptions enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to anon, authenticated
  using (age >= 18);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists registrations_select_own on public.registrations;
create policy registrations_select_own on public.registrations
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists registrations_insert_own on public.registrations;
create policy registrations_insert_own on public.registrations
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists suspensions_select on public.suspensions;
create policy suspensions_select on public.suspensions
  for select to authenticated
  using (user_id = auth.uid() or public.is_vosi_admin());

drop policy if exists suspensions_admin on public.suspensions;
create policy suspensions_admin on public.suspensions
  for all to authenticated
  using (public.is_vosi_admin())
  with check (public.is_vosi_admin());

drop policy if exists demo_profiles_public on public.demo_profiles;
create policy demo_profiles_public on public.demo_profiles
  for select to anon, authenticated
  using (true);

drop policy if exists stories_public on public.stories;
create policy stories_public on public.stories
  for select to anon, authenticated
  using (true);

drop policy if exists stories_insert on public.stories;
create policy stories_insert on public.stories
  for insert to authenticated
  with check (user_id = auth.uid() and demo_profile_id is null);

drop policy if exists stories_update on public.stories;
create policy stories_update on public.stories
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and demo_profile_id is null);

drop policy if exists stories_delete on public.stories;
create policy stories_delete on public.stories
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists comments_public on public.comments;
create policy comments_public on public.comments
  for select to anon, authenticated
  using (true);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists reactions_public on public.reactions;
create policy reactions_public on public.reactions
  for select to anon, authenticated
  using (true);

drop policy if exists reactions_insert on public.reactions;
create policy reactions_insert on public.reactions
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists reactions_delete on public.reactions;
create policy reactions_delete on public.reactions
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists rooms_public on public.rooms;
create policy rooms_public on public.rooms
  for select to anon, authenticated
  using (true);

drop policy if exists room_messages_select on public.room_messages;
create policy room_messages_select on public.room_messages
  for select to authenticated
  using (
    public.heylo_active()
    and room_id in (
      select id
      from public.rooms
      where age_group is null
         or age_group = public.heylo_age_group()
    )
  );

drop policy if exists room_messages_insert on public.room_messages;
create policy room_messages_insert on public.room_messages
  for insert to authenticated
  with check (
    public.heylo_active()
    and user_id = auth.uid()
    and demo_profile_id is null
    and room_id in (
      select id
      from public.rooms
      where age_group is null
         or age_group = public.heylo_age_group()
    )
  );

drop policy if exists direct_messages_select on public.direct_messages;
create policy direct_messages_select on public.direct_messages
  for select to authenticated
  using (
    public.heylo_active()
    and (sender_id = auth.uid() or recipient_id = auth.uid())
  );

drop policy if exists direct_messages_insert on public.direct_messages;
create policy direct_messages_insert on public.direct_messages
  for insert to authenticated
  with check (
    public.heylo_active()
    and sender_id = auth.uid()
    and recipient_id <> auth.uid()
    and not public.heylo_blocked(recipient_id)
  );

drop policy if exists blocks_select on public.blocks;
create policy blocks_select on public.blocks
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks
  for insert to authenticated
  with check (public.heylo_active() and user_id = auth.uid());

drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.is_vosi_admin());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert to authenticated
  with check (public.heylo_active() and reporter_id = auth.uid());

drop policy if exists venues_select on public.venues;
create policy venues_select on public.venues
  for select to anon, authenticated
  using (
    status = 'activo'
    or (
      auth.uid() is not null
      and (owner_id = auth.uid() or public.is_vosi_admin())
    )
  );

drop policy if exists venues_insert on public.venues;
create policy venues_insert on public.venues
  for insert to authenticated
  with check (
    public.heylo_active()
    and owner_id = auth.uid()
    and status = 'pendiente'
  );

drop policy if exists venues_update on public.venues;
create policy venues_update on public.venues
  for update to authenticated
  using (owner_id = auth.uid() or public.is_vosi_admin())
  with check (owner_id = auth.uid() or public.is_vosi_admin());

drop policy if exists venues_delete on public.venues;
create policy venues_delete on public.venues
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_vosi_admin());

drop policy if exists coupon_redemptions_select on public.coupon_redemptions;
create policy coupon_redemptions_select on public.coupon_redemptions
  for select to authenticated
  using (user_id = auth.uid() or public.is_vosi_admin());

drop policy if exists coupon_redemptions_insert on public.coupon_redemptions;
create policy coupon_redemptions_insert on public.coupon_redemptions
  for insert to authenticated
  with check (public.heylo_active() and user_id = auth.uid());

drop policy if exists coupon_redemptions_delete on public.coupon_redemptions;
create policy coupon_redemptions_delete on public.coupon_redemptions
  for delete to authenticated
  using (user_id = auth.uid() or public.is_vosi_admin());

grant select on public.demo_profiles, public.stories, public.comments, public.reactions,
  public.rooms, public.venues to anon, authenticated;

grant select on public.profiles, public.registrations, public.suspensions,
  public.room_messages, public.direct_messages, public.blocks, public.reports,
  public.coupon_redemptions to authenticated;

grant update on public.profiles to authenticated;
grant insert, update, delete on public.stories to authenticated;
grant insert, update, delete on public.comments to authenticated;
grant insert, delete on public.reactions to authenticated;
grant insert on public.room_messages, public.direct_messages, public.blocks,
  public.reports, public.registrations, public.coupon_redemptions to authenticated;
grant delete on public.blocks, public.coupon_redemptions to authenticated;
grant insert, update, delete on public.venues to authenticated;
