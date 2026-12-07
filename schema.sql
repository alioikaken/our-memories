-- OUR MEMORIES — Supabase schema
-- Run this in Supabase SQL Editor after creating your project.
-- Each authenticated user owns a private collection. For a shared couple space,
-- invite the second partner and add their auth UUID to the same couple_members row.

create extension if not exists pgcrypto;

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our little world',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'partner' check (role in ('owner','partner')),
  created_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  description text not null default '',
  date date not null,
  city text not null default '',
  address text not null default '',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  category text not null default 'Other',
  personal_note text not null default '',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.memory_photos (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  couple_id uuid not null references public.couples(id) on delete cascade,
  image_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.future_places (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  city text not null,
  latitude double precision,
  longitude double precision,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.couple_settings (
  couple_id uuid primary key references public.couples(id) on delete cascade,
  partner_one text not null default '',
  partner_two text not null default '',
  relationship_start_date date,
  cover_image_path text,
  personal_message text not null default '',
  updated_at timestamptz not null default now()
);

create or replace function public.is_couple_member(target_couple uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.couple_members
    where couple_id = target_couple and user_id = auth.uid()
  );
$$;

alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.memories enable row level security;
alter table public.memory_photos enable row level security;
alter table public.future_places enable row level security;
alter table public.couple_settings enable row level security;

create policy "members can view their couple" on public.couples
for select using (public.is_couple_member(id));
create policy "authenticated users create a couple" on public.couples
for insert with check (auth.uid() = created_by);
create policy "members can update their couple" on public.couples
for update using (public.is_couple_member(id)) with check (public.is_couple_member(id));

create policy "members can view membership" on public.couple_members
for select using (user_id = auth.uid() or public.is_couple_member(couple_id));
create policy "owner adds members" on public.couple_members
for insert with check (
  user_id = auth.uid()
  or exists (select 1 from public.couples c where c.id = couple_id and c.created_by = auth.uid())
);
create policy "owner removes members" on public.couple_members
for delete using (exists (select 1 from public.couples c where c.id = couple_id and c.created_by = auth.uid()));

create policy "members manage memories" on public.memories
for all using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

create policy "members manage photo metadata" on public.memory_photos
for all using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

create policy "members manage future places" on public.future_places
for all using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

create policy "members manage couple settings" on public.couple_settings
for all using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

-- Create a PRIVATE storage bucket named "memory-photos" in Storage settings.
-- Store objects under: <couple_id>/<filename>
-- Then add storage policies below.
create policy "couple members read memory photos"
on storage.objects for select to authenticated
using (
  bucket_id = 'memory-photos'
  and public.is_couple_member(((storage.foldername(name))[1])::uuid)
);
create policy "couple members upload memory photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'memory-photos'
  and public.is_couple_member(((storage.foldername(name))[1])::uuid)
);
create policy "couple members delete memory photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'memory-photos'
  and public.is_couple_member(((storage.foldername(name))[1])::uuid)
);
