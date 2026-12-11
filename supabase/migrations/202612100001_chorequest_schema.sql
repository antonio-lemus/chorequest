-- Initial ChoreQuest Schema, Indexes, RLS, and RPCs
-- Applied to Supabase project pnnulvuoedoagxgmqtfi

create schema if not exists private;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  theme_emoji text not null default '🏡',
  created_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  role text not null check (role in ('admin', 'member')) default 'member',
  avatar_id text not null default 'fox',
  accent_color text not null default '#f97316',
  xp integer not null default 0 check (xp >= 0),
  weekly_xp integer not null default 0 check (weekly_xp >= 0),
  gold integer not null default 0 check (gold >= 0),
  streak_count integer not null default 0 check (streak_count >= 0),
  last_completed_date date,
  streak_freezes integer not null default 0 check (streak_freezes >= 0),
  earned_badges jsonb not null default '[]'::jsonb,
  bounties_completed integer not null default 0 check (bounties_completed >= 0),
  roulette_completed integer not null default 0 check (roulette_completed >= 0),
  bosses_defeated integer not null default 0 check (bosses_defeated >= 0),
  early_bird_count integer not null default 0 check (early_bird_count >= 0),
  epic_completed integer not null default 0 check (epic_completed >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.chores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  description text not null default '',
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard', 'epic')) default 'medium',
  gold_reward integer not null default 45 check (gold_reward >= 0),
  xp_reward integer not null default 50 check (xp_reward >= 0),
  due_date date not null default current_date,
  recurrence jsonb not null default '{"frequency":"none"}'::jsonb,
  assignee_id uuid references public.members(id) on delete set null,
  is_open_bounty boolean not null default false,
  bounty_bonus_percent integer not null default 0 check (bounty_bonus_percent >= 0),
  roulette_bonus_percent integer not null default 0 check (roulette_bonus_percent >= 0),
  requires_photo_proof boolean not null default false,
  status text not null check (status in ('open', 'pending_approval', 'completed')) default 'open',
  photo_proof_path text,
  photo_proof_note text,
  rejection_note text,
  submitted_by_id uuid references public.members(id) on delete set null,
  submitted_at timestamptz,
  completed_by_id uuid references public.members(id) on delete set null,
  completed_at timestamptz,
  created_by_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  description text not null default '',
  cost_gold integer not null check (cost_gold >= 0),
  icon text not null default '🎁',
  category text not null check (category in ('custom', 'streak_freeze')) default 'custom',
  is_active boolean not null default true,
  created_by_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.redemptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  reward_id uuid references public.rewards(id) on delete set null,
  reward_title text not null,
  reward_icon text not null default '🎁',
  cost_gold integer not null check (cost_gold >= 0),
  member_id uuid not null references public.members(id) on delete cascade,
  status text not null check (status in ('pending', 'fulfilled', 'refunded')) default 'pending',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by_id uuid references public.members(id) on delete set null
);

create table if not exists public.boss_battles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  subtitle text not null default '',
  boss_avatar text not null check (boss_avatar in ('dragon', 'kraken', 'golem', 'hydra')) default 'dragon',
  max_hp integer not null check (max_hp > 0),
  current_hp integer not null check (current_hp >= 0),
  group_reward text not null,
  week_start_date date not null,
  week_end_date date not null,
  status text not null check (status in ('active', 'defeated')) default 'active',
  defeated_at timestamptz,
  contributions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  type text not null,
  actor_id uuid references public.members(id) on delete set null,
  message text not null,
  detail text,
  xp_delta integer,
  gold_delta integer,
  created_at timestamptz not null default now()
);

create index if not exists members_household_id_idx on public.members (household_id);
create index if not exists members_user_id_idx on public.members (user_id);
create index if not exists chores_household_status_idx on public.chores (household_id, status);
create index if not exists chores_assignee_id_idx on public.chores (assignee_id);
create index if not exists chores_submitted_by_id_idx on public.chores (submitted_by_id);
create index if not exists chores_completed_by_id_idx on public.chores (completed_by_id);
create index if not exists chores_created_by_id_idx on public.chores (created_by_id);
create index if not exists rewards_household_id_idx on public.rewards (household_id);
create index if not exists rewards_created_by_id_idx on public.rewards (created_by_id);
create index if not exists redemptions_household_status_idx on public.redemptions (household_id, status);
create index if not exists redemptions_member_id_idx on public.redemptions (member_id);
create index if not exists redemptions_reward_id_idx on public.redemptions (reward_id);
create index if not exists redemptions_resolved_by_id_idx on public.redemptions (resolved_by_id);
create index if not exists boss_battles_household_status_idx on public.boss_battles (household_id, status);
create index if not exists activities_household_created_idx on public.activities (household_id, created_at desc);
create index if not exists activities_actor_id_idx on public.activities (actor_id);
create index if not exists households_created_by_user_idx on public.households (created_by_user_id);

create or replace function private.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.members
    where household_id = p_household_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_household_admin(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.members
    where household_id = p_household_id
      and user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on function private.is_household_member(uuid) from public, anon;
grant execute on function private.is_household_member(uuid) to authenticated;
revoke all on function private.is_household_admin(uuid) from public, anon;
grant execute on function private.is_household_admin(uuid) to authenticated;

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.chores enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;
alter table public.boss_battles enable row level security;
alter table public.activities enable row level security;

create policy "households_select_member" on public.households
  for select to authenticated
  using ((select private.is_household_member(id)));

create policy "households_insert_creator" on public.households
  for insert to authenticated
  with check ((select auth.uid()) = created_by_user_id);

create policy "households_update_admin" on public.households
  for update to authenticated
  using ((select private.is_household_admin(id)))
  with check ((select private.is_household_admin(id)));

create policy "members_select_household" on public.members
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "members_insert_admin_or_founder" on public.members
  for insert to authenticated
  with check (
    (select private.is_household_admin(household_id))
    or exists (
      select 1 from public.households h
      where h.id = household_id
        and h.created_by_user_id = (select auth.uid())
    )
  );

create policy "members_update_household" on public.members
  for update to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy "members_delete_admin" on public.members
  for delete to authenticated
  using ((select private.is_household_admin(household_id)));

create policy "chores_select_household" on public.chores
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "chores_insert_household" on public.chores
  for insert to authenticated
  with check ((select private.is_household_member(household_id)));

create policy "chores_update_household" on public.chores
  for update to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy "chores_delete_admin_or_creator" on public.chores
  for delete to authenticated
  using (
    (select private.is_household_admin(household_id))
    or exists (
      select 1 from public.members m
      where m.id = chores.created_by_id
        and m.household_id = chores.household_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "rewards_select_household" on public.rewards
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "rewards_insert_admin" on public.rewards
  for insert to authenticated
  with check ((select private.is_household_admin(household_id)));

create policy "rewards_update_admin" on public.rewards
  for update to authenticated
  using ((select private.is_household_admin(household_id)))
  with check ((select private.is_household_admin(household_id)));

create policy "rewards_delete_admin" on public.rewards
  for delete to authenticated
  using ((select private.is_household_admin(household_id)));

create policy "redemptions_select_household" on public.redemptions
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "redemptions_insert_household" on public.redemptions
  for insert to authenticated
  with check ((select private.is_household_member(household_id)));

create policy "redemptions_update_admin" on public.redemptions
  for update to authenticated
  using ((select private.is_household_admin(household_id)))
  with check ((select private.is_household_admin(household_id)));

create policy "boss_battles_select_household" on public.boss_battles
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "boss_battles_insert_admin" on public.boss_battles
  for insert to authenticated
  with check ((select private.is_household_admin(household_id)));

create policy "boss_battles_update_household" on public.boss_battles
  for update to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy "boss_battles_delete_admin" on public.boss_battles
  for delete to authenticated
  using ((select private.is_household_admin(household_id)));

create policy "activities_select_household" on public.activities
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy "activities_insert_household" on public.activities
  for insert to authenticated
  with check ((select private.is_household_member(household_id)));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chore-proofs',
  'chore-proofs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "chore_proofs_select_household" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chore-proofs'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

create policy "chore_proofs_insert_household" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chore-proofs'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

create policy "chore_proofs_update_household" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'chore-proofs'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  )
  with check (
    bucket_id = 'chore-proofs'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

create policy "chore_proofs_delete_household" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chore-proofs'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

alter publication supabase_realtime add table public.households;
alter publication supabase_realtime add table public.members;
alter publication supabase_realtime add table public.chores;
alter publication supabase_realtime add table public.rewards;
alter publication supabase_realtime add table public.redemptions;
alter publication supabase_realtime add table public.boss_battles;
alter publication supabase_realtime add table public.activities;
