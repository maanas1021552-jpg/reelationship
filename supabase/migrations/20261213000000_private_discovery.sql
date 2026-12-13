create schema reelationship_discovery;
revoke all on schema reelationship_discovery from public, anon, authenticated;

create table reelationship_discovery.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  card_id uuid not null unique default gen_random_uuid(),
  profile_id uuid references public.cinematic_profiles (user_id) on delete set null,
  display_name text check (char_length(display_name) between 1 and 40),
  check (profile_id is null or (profile_id = user_id and display_name is not null))
);

create table reelationship_discovery.decisions (
  viewer_id uuid not null references reelationship_discovery.members (user_id) on delete cascade,
  target_id uuid not null references reelationship_discovery.members (user_id) on delete cascade,
  decision text not null check (decision in ('like', 'pass')),
  primary key (viewer_id, target_id),
  check (viewer_id <> target_id)
);
create index discovery_decisions_target_idx on reelationship_discovery.decisions (target_id);

create table reelationship_discovery.blocks (
  viewer_id uuid not null references auth.users (id) on delete cascade,
  target_id uuid not null references auth.users (id) on delete cascade,
  primary key (viewer_id, target_id),
  check (viewer_id <> target_id)
);
create index discovery_blocks_target_idx on reelationship_discovery.blocks (target_id, viewer_id);

create table reelationship_discovery.reports (
  viewer_id uuid not null references auth.users (id) on delete cascade,
  target_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('harassment', 'inappropriate', 'impersonation', 'other')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  primary key (viewer_id, target_id),
  check (viewer_id <> target_id)
);
create index discovery_reports_target_idx on reelationship_discovery.reports (target_id);

alter table reelationship_discovery.members enable row level security;
alter table reelationship_discovery.decisions enable row level security;
alter table reelationship_discovery.blocks enable row level security;
alter table reelationship_discovery.reports enable row level security;

create view reelationship_discovery.eligible_accounts as
select u.id as user_id
from auth.users u
where u.email_confirmed_at is not null
  and (u.raw_user_meta_data -> 'adult_attested') = 'true'::jsonb
  and (u.banned_until is null or u.banned_until <= now());

create view reelationship_discovery.active_members as
select m.user_id, m.card_id, m.display_name
from reelationship_discovery.members m
join reelationship_discovery.eligible_accounts a on a.user_id = m.user_id
where m.profile_id is not null;

-- Only the fields listed in the opt-in form enter the shared card.
create view reelationship_discovery.cards as
select m.user_id, jsonb_build_object(
  'id', m.card_id,
  'name', m.display_name,
  'movies', (
    select jsonb_agg(jsonb_build_object('id', f.tmdb_id, 'title', f.title,
      'year', f.release_year, 'poster', f.poster_path) order by f.position)
    from public.cinematic_favorite_movies f
    where f.user_id = m.user_id
  ),
  'genres', coalesce((
    select jsonb_agg(jsonb_build_object('id', g.item -> 'id', 'name', g.item -> 'name') order by g.position)
    from jsonb_array_elements(p.genres) with ordinality as g(item, position)
  ), '[]'::jsonb)
) as card
from reelationship_discovery.active_members m
join public.cinematic_profiles p on p.user_id = m.user_id;

revoke all on all tables in schema reelationship_discovery from public, anon, authenticated;

create function public.read_discovery()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  membership reelationship_discovery.members%rowtype;
  result jsonb;
begin
  if viewer is null then
    return jsonb_build_object('status', 'sign-in');
  end if;
  select * into membership from reelationship_discovery.members where user_id = viewer;
  if not found then
    return jsonb_build_object('status', 'invite');
  end if;
  if not exists (select 1 from reelationship_discovery.eligible_accounts e where e.user_id = viewer) then
    return jsonb_build_object('status', 'ineligible');
  end if;
  if membership.profile_id is null then
    if (select count(*) from public.cinematic_favorite_movies f where f.user_id = viewer) <> 4 then
      return jsonb_build_object('status', 'profile');
    end if;
    return jsonb_build_object('status', 'ready', 'name', coalesce(membership.display_name, ''));
  end if;

  with visible as (
    select m.user_id, m.card_id, own.decision,
      coalesce(own.decision = 'like' and other.decision = 'like', false) as matched
    from reelationship_discovery.active_members m
    left join reelationship_discovery.decisions own on own.viewer_id = viewer and own.target_id = m.user_id
    left join reelationship_discovery.decisions other on other.viewer_id = m.user_id and other.target_id = viewer
    where m.user_id <> viewer
      and not exists (select 1 from reelationship_discovery.blocks b
        where (b.viewer_id = viewer and b.target_id = m.user_id)
           or (b.viewer_id = m.user_id and b.target_id = viewer))
  ), candidates as (
    select v.user_id, v.card_id from visible v where v.decision is null order by v.card_id limit 100
  )
  select jsonb_build_object(
    'status', 'active',
    'self', (select card from reelationship_discovery.cards where user_id = viewer),
    'candidates', coalesce((select jsonb_agg(c.card order by v.card_id) from candidates v
      join reelationship_discovery.cards c on c.user_id = v.user_id), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(c.card order by v.card_id) from visible v
      join reelationship_discovery.cards c on c.user_id = v.user_id where v.matched), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- A null name pauses discovery. A new opt-in only shares a complete saved profile.
create function public.set_discovery_visibility(name text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  trimmed_name text := btrim(name);
begin
  if name is null then
    update reelationship_discovery.members set profile_id = null where user_id = viewer;
    return found;
  end if;
  if char_length(trimmed_name) not between 1 and 40 or trimmed_name ~ '[[:cntrl:]]'
    or not exists (select 1 from reelationship_discovery.eligible_accounts e where e.user_id = viewer) then
    return false;
  end if;

  -- Lock in the same order as a profile deletion using the membership foreign key.
  perform 1 from public.cinematic_profiles where user_id = viewer for key share;
  if not found or (select count(*) from public.cinematic_favorite_movies where user_id = viewer) <> 4 then
    return false;
  end if;
  update reelationship_discovery.members set display_name = trimmed_name, profile_id = viewer where user_id = viewer;
  return found;
end;
$$;

create function public.respond_to_discovery(card uuid, response text, report_reason text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  other uuid;
begin
  if viewer is null or card is null or response is null or response not in ('like', 'pass', 'block', 'report')
    or (response = 'report' and (report_reason is null or report_reason not in ('harassment', 'inappropriate', 'impersonation', 'other'))) then
    return 'unavailable';
  end if;

  select user_id into other from reelationship_discovery.members where card_id = card;
  if other is null or other = viewer then return 'unavailable'; end if;

  -- Serialize reciprocal actions and visibility changes for this pair.
  perform 1 from reelationship_discovery.members where user_id in (viewer, other) order by user_id for update;
  if not exists (select 1 from reelationship_discovery.active_members where user_id = viewer)
    or not exists (select 1 from reelationship_discovery.active_members where user_id = other and card_id = card)
    or exists (select 1 from reelationship_discovery.blocks b
      where (b.viewer_id = viewer and b.target_id = other) or (b.viewer_id = other and b.target_id = viewer)) then
    return 'unavailable';
  end if;

  if response in ('like', 'pass') then
    insert into reelationship_discovery.decisions (viewer_id, target_id, decision)
    values (viewer, other, response) on conflict do nothing;
    if not found then return 'recorded'; end if;
    if response = 'like' and exists (select 1 from reelationship_discovery.decisions
      where viewer_id = other and target_id = viewer and decision = 'like') then
      return 'matched';
    end if;
    return response;
  end if;

  insert into reelationship_discovery.blocks (viewer_id, target_id) values (viewer, other);
  if response = 'report' then
    insert into reelationship_discovery.reports (viewer_id, target_id, reason) values (viewer, other, report_reason);
  end if;
  return response;
end;
$$;

revoke all on function public.read_discovery(), public.set_discovery_visibility(text),
  public.respond_to_discovery(uuid, text, text) from public, anon, authenticated;
grant execute on function public.read_discovery(), public.set_discovery_visibility(text),
  public.respond_to_discovery(uuid, text, text) to authenticated;
