-- Vosi+ RLS
-- Ejecutar después de las migraciones existentes.

alter table public.venues
  add column if not exists owner_id uuid references auth.users(id) on delete cascade,
  add column if not exists status text not null default 'activo',
  add column if not exists province text not null default '',
  add column if not exists fecha_inicio date,
  add column if not exists fecha_fin date,
  add column if not exists plan text,
  add column if not exists payment_mode text;

alter table public.venues
  drop constraint if exists venues_status_check,
  add constraint venues_status_check
  check (status in ('pendiente', 'activo', 'pausado'));

update public.venues
set status = 'activo'
where status is null or status = '';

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
alter table storage.objects enable row level security;

create or replace function public.is_vosi_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and coalesce(
      (auth.jwt() -> 'app_metadata' ->> 'admin')::boolean,
      false
    );
$$;

revoke all on function public.is_vosi_admin() from public, anon;
grant execute on function public.is_vosi_admin() to authenticated, service_role;

-- Privilegios mínimos sobre las tablas protegidas
grant select on public.demo_profiles, public.stories, public.comments, public.reactions,
  public.rooms, public.venues to anon, authenticated;

grant select on public.profiles, public.registrations, public.suspensions,
  public.room_messages, public.direct_messages, public.blocks, public.reports,
  public.coupon_redemptions to authenticated;

grant update on public.profiles to authenticated;
grant insert, update, delete on public.stories to authenticated;
grant insert, update, delete on public.comments to authenticated;
grant insert, delete on public.reactions to authenticated;
grant insert on public.room_messages, public.direct_messages,
  public.blocks, public.reports, public.registrations,
  public.coupon_redemptions to authenticated;
grant delete on public.blocks, public.coupon_redemptions to authenticated;
grant insert, update, delete on public.venues to authenticated;

-- Perfiles
drop policy if exists profiles_public on public.profiles;
drop policy if exists profiles_member on public.profiles;
drop policy if exists profiles_edit on public.profiles;
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;

create policy profiles_select on public.profiles
  for select to anon, authenticated
  using (age >= 18);

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Registros y suspensiones
drop policy if exists registration_own on public.registrations;
drop policy if exists registrations_select_own on public.registrations;
drop policy if exists registrations_insert_own on public.registrations;
drop policy if exists suspension_own on public.suspensions;
drop policy if exists suspensions_select_own on public.suspensions;
drop policy if exists suspensions_admin on public.suspensions;

create policy registrations_select_own on public.registrations
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy registrations_insert_own on public.registrations
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy suspensions_select_own on public.suspensions
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_vosi_admin());

create policy suspensions_admin on public.suspensions
  for all to authenticated
  using (public.is_vosi_admin())
  with check (public.is_vosi_admin());

-- Datos de demostración
drop policy if exists demo_read on public.demo_profiles;
create policy demo_read on public.demo_profiles
  for select to anon, authenticated
  using (true);

-- Historias públicas y datos propios
drop policy if exists stories_public on public.stories;
drop policy if exists stories_member on public.stories;
drop policy if exists stories_select on public.stories;
drop policy if exists story_create on public.stories;
drop policy if exists stories_insert on public.stories;
drop policy if exists stories_update on public.stories;
drop policy if exists stories_delete on public.stories;

create policy stories_select on public.stories
  for select to anon, authenticated
  using (true);

create policy stories_insert on public.stories
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and demo_profile_id is null
  );

create policy stories_update on public.stories
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and demo_profile_id is null);

create policy stories_delete on public.stories
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Comentarios
drop policy if exists comment_read on public.comments;
drop policy if exists comment_create on public.comments;
drop policy if exists comments_select on public.comments;
drop policy if exists comments_insert on public.comments;
drop policy if exists comments_update on public.comments;
drop policy if exists comments_delete on public.comments;

create policy comments_select on public.comments
  for select to anon, authenticated
  using (true);

create policy comments_insert on public.comments
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy comments_update on public.comments
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy comments_delete on public.comments
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Reacciones
drop policy if exists reactions_read on public.reactions;
drop policy if exists reaction_create on public.reactions;
drop policy if exists reaction_delete on public.reactions;
drop policy if exists reactions_select on public.reactions;
drop policy if exists reactions_insert on public.reactions;
drop policy if exists reactions_delete on public.reactions;

create policy reactions_select on public.reactions
  for select to anon, authenticated
  using (true);

create policy reactions_insert on public.reactions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy reactions_delete on public.reactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Salas y mensajes grupales
drop policy if exists rooms_read on public.rooms;
drop policy if exists rooms_select on public.rooms;
drop policy if exists room_read on public.room_messages;
drop policy if exists room_send on public.room_messages;
drop policy if exists room_messages_select on public.room_messages;
drop policy if exists room_messages_insert on public.room_messages;

create policy rooms_select on public.rooms
  for select to anon, authenticated
  using (true);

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
    and (user_id is null or not public.heylo_blocked(coalesce(user_id, '00000000-0000-0000-0000-000000000000')))
  );

create policy room_messages_insert on public.room_messages
  for insert to authenticated
  with check (
    public.heylo_active()
    and user_id = (select auth.uid())
    and demo_profile_id is null
    and room_id in (
      select id
      from public.rooms
      where age_group is null
         or age_group = public.heylo_age_group()
    )
  );

-- Chats privados: solo el remitente y el destinatario
drop policy if exists direct_read on public.direct_messages;
drop policy if exists direct_send on public.direct_messages;
drop policy if exists direct_messages_select on public.direct_messages;
drop policy if exists direct_messages_insert on public.direct_messages;

create policy direct_messages_select on public.direct_messages
  for select to authenticated
  using (
    public.heylo_active()
    and (
      sender_id = (select auth.uid())
      or recipient_id = (select auth.uid())
    )
  );

create policy direct_messages_insert on public.direct_messages
  for insert to authenticated
  with check (
    public.heylo_active()
    and sender_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and not public.heylo_blocked(recipient_id)
  );

-- Bloqueos y reportes
drop policy if exists block_read on public.blocks;
drop policy if exists block_create on public.blocks;
drop policy if exists block_delete on public.blocks;
drop policy if exists blocks_select on public.blocks;
drop policy if exists blocks_insert on public.blocks;
drop policy if exists blocks_delete on public.blocks;

create policy blocks_select on public.blocks
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy blocks_insert on public.blocks
  for insert to authenticated
  with check (
    public.heylo_active()
    and user_id = (select auth.uid())
  );

create policy blocks_delete on public.blocks
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists report_read on public.reports;
drop policy if exists report_create on public.reports;
drop policy if exists reports_select on public.reports;
drop policy if exists reports_insert on public.reports;

create policy reports_select on public.reports
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or public.is_vosi_admin()
  );

create policy reports_insert on public.reports
  for insert to authenticated
  with check (
    public.heylo_active()
    and reporter_id = (select auth.uid())
  );

-- Comercios
drop policy if exists venue_read on public.venues;
drop policy if exists venues_select on public.venues;
drop policy if exists venues_insert on public.venues;
drop policy if exists venues_update on public.venues;
drop policy if exists venues_delete on public.venues;

create policy venues_select on public.venues
  for select to anon, authenticated
  using (
    status = 'activo'
    or (
      auth.uid() is not null
      and (
        owner_id = (select auth.uid())
        or public.is_vosi_admin()
      )
    )
  );

create policy venues_insert on public.venues
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'pendiente'
  );

create policy venues_update on public.venues
  for update to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_vosi_admin()
  )
  with check (
    owner_id = (select auth.uid())
    or public.is_vosi_admin()
  );

create policy venues_delete on public.venues
  for delete to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_vosi_admin()
  );

-- Cupones canjeados
drop policy if exists coupon_read on public.coupon_redemptions;
drop policy if exists coupon_create on public.coupon_redemptions;
drop policy if exists coupon_redemptions_select on public.coupon_redemptions;
drop policy if exists coupon_redemptions_insert on public.coupon_redemptions;
drop policy if exists coupon_redemptions_delete on public.coupon_redemptions;

create policy coupon_redemptions_select on public.coupon_redemptions
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_vosi_admin());

create policy coupon_redemptions_insert on public.coupon_redemptions
  for insert to authenticated
  with check (
    public.heylo_active()
    and user_id = (select auth.uid())
  );

create policy coupon_redemptions_delete on public.coupon_redemptions
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_vosi_admin());

-- Storage privado
drop policy if exists avatar_read on storage.objects;
drop policy if exists avatar_upload on storage.objects;
drop policy if exists avatar_update on storage.objects;
drop policy if exists avatar_delete on storage.objects;

create policy avatar_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and public.heylo_active()
  );

create policy avatar_upload on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and public.heylo_active()
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatar_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatar_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists chat_photo_read on storage.objects;
drop policy if exists chat_photo_upload on storage.objects;

create policy chat_photo_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-photos'
    and public.heylo_active()
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (storage.foldername(name))[2] = (select auth.uid())::text
    )
  );

create policy chat_photo_upload on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-photos'
    and public.heylo_active()
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
