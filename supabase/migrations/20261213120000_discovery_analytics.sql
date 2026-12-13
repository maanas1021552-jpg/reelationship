create schema reelationship_analytics;
revoke all on schema reelationship_analytics from public, anon, authenticated;

create table reelationship_analytics.consents (
  user_id uuid primary key references reelationship_discovery.members (user_id) on delete cascade
    references public.cinematic_profiles (user_id) on delete cascade,
  granted_at timestamptz not null default now()
);

create table reelationship_analytics.exposures (
  id uuid primary key default gen_random_uuid(),
  viewer_id uuid not null references reelationship_analytics.consents (user_id) on delete cascade,
  target_id uuid not null references reelationship_analytics.consents (user_id) on delete cascade,
  feature_version smallint not null default 1,
  ranker_version text not null default 'weighted-v1',
  film_overlap double precision not null check (film_overlap between 0 and 1),
  ranked_film_overlap double precision not null check (ranked_film_overlap between 0 and 1),
  genre_overlap double precision check (genre_overlap between 0 and 1),
  served_at timestamptz not null default now(),
  displayed_at timestamptz check (displayed_at >= served_at),
  response text check (response in ('like', 'pass')),
  responded_at timestamptz,
  matched_at timestamptz,
  unique (viewer_id, target_id),
  check (viewer_id <> target_id),
  check ((response is null) = (responded_at is null)),
  check (responded_at is null or (displayed_at is not null and responded_at >= displayed_at)),
  check (matched_at is null or (response = 'like' and matched_at >= responded_at))
);
create index discovery_exposures_target_idx on reelationship_analytics.exposures (target_id);
create index discovery_exposures_served_idx on reelationship_analytics.exposures (served_at);

alter table reelationship_analytics.consents enable row level security;
alter table reelationship_analytics.exposures enable row level security;

create function public.set_discovery_measurement(enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
begin
  if viewer is null or enabled is null then return false; end if;
  if enabled then
    insert into reelationship_analytics.consents (user_id)
    select m.user_id from reelationship_discovery.members m
    join reelationship_discovery.eligible_accounts a using (user_id)
    join public.cinematic_profiles p using (user_id)
    where m.user_id = viewer
    on conflict do nothing;
    return exists (select 1 from reelationship_analytics.consents where user_id = viewer);
  end if;
  delete from reelationship_analytics.consents where user_id = viewer;
  return true;
end;
$$;

-- Derive the feature snapshot in the database. The request carries no scores or labels.
create function public.serve_discovery_measurement(card uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  other uuid;
  exposure uuid;
  opted_in boolean;
begin
  if viewer is null then return null; end if;
  opted_in := exists (select 1 from reelationship_analytics.consents where user_id = viewer);
  if card is not null and opted_in then
    select a.user_id into other from reelationship_discovery.active_members a
    join reelationship_analytics.consents c using (user_id)
    where a.card_id = card and a.user_id <> viewer;

    if other is not null
      and exists (select 1 from reelationship_discovery.active_members where user_id = viewer)
      and not exists (select 1 from reelationship_discovery.decisions d where d.viewer_id = viewer and d.target_id = other)
      and not exists (select 1 from reelationship_discovery.blocks b
        where (b.viewer_id = viewer and b.target_id = other) or (b.viewer_id = other and b.target_id = viewer)) then
      with films as (
        select f.tmdb_id, max(5 - f.position) filter (where f.user_id = viewer) as a,
          max(5 - f.position) filter (where f.user_id = other) as b
        from public.cinematic_favorite_movies f where f.user_id in (viewer, other) group by f.tmdb_id
      ), genres as (
        select item ->> 'id' as id, bool_or(p.user_id = viewer) as a, bool_or(p.user_id = other) as b
        from public.cinematic_profiles p cross join lateral jsonb_array_elements(p.genres) as g(item)
        where p.user_id in (viewer, other) group by item ->> 'id'
      )
      insert into reelationship_analytics.exposures (viewer_id, target_id, film_overlap, ranked_film_overlap, genre_overlap)
      select viewer, other,
        (select count(*) filter (where a is not null and b is not null)::double precision / count(*) from films),
        (select sum(least(coalesce(a, 0), coalesce(b, 0)))::double precision / sum(greatest(a, b)) from films),
        (select case when bool_or(a) and bool_or(b) then
          count(*) filter (where a and b)::double precision / count(*) end from genres)
      on conflict (viewer_id, target_id) do update set id = excluded.id, served_at = excluded.served_at,
        feature_version = excluded.feature_version, ranker_version = excluded.ranker_version, film_overlap = excluded.film_overlap,
        ranked_film_overlap = excluded.ranked_film_overlap, genre_overlap = excluded.genre_overlap
      where exposures.displayed_at is null and exposures.served_at < now() - interval '1 day';

      select id into exposure from reelationship_analytics.exposures where viewer_id = viewer and target_id = other;
    end if;
  end if;
  return jsonb_build_object('enabled', opted_in, 'exposure', exposure);
end;
$$;

create function public.display_discovery_measurement(exposure uuid, card uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update reelationship_analytics.exposures e
  set displayed_at = now()
  from reelationship_discovery.active_members target, reelationship_discovery.active_members viewer
  where e.id = exposure and e.viewer_id = auth.uid() and e.displayed_at is null
    and viewer.user_id = e.viewer_id and target.user_id = e.target_id and target.card_id = card
    and e.served_at >= now() - interval '1 day'
    and not exists (select 1 from reelationship_discovery.decisions d where d.viewer_id = e.viewer_id and d.target_id = e.target_id)
    and not exists (select 1 from reelationship_discovery.blocks b
      where (b.viewer_id = e.viewer_id and b.target_id = e.target_id)
         or (b.viewer_id = e.target_id and b.target_id = e.viewer_id));
$$;

create function reelationship_analytics.attribute_decision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update reelationship_analytics.exposures set response = new.decision, responded_at = now()
  where viewer_id = new.viewer_id and target_id = new.target_id
    and displayed_at >= now() - interval '7 days' and responded_at is null;

  if new.decision = 'like' and exists (select 1 from reelationship_discovery.decisions d
    where d.viewer_id = new.target_id and d.target_id = new.viewer_id and d.decision = 'like') then
    update reelationship_analytics.exposures e set matched_at = now()
    where ((e.viewer_id = new.viewer_id and e.target_id = new.target_id)
        or (e.viewer_id = new.target_id and e.target_id = new.viewer_id))
      and e.response = 'like' and e.responded_at >= now() - interval '7 days' and e.matched_at is null;
  end if;
  return new;
end;
$$;

create trigger discovery_analytics_attribute_decision
after insert on reelationship_discovery.decisions
for each row execute function reelationship_analytics.attribute_decision();

-- Served-date cohorts. The match column counts attributed exposures, not distinct couples.
create view reelationship_analytics.daily_discovery_funnel as
select (served_at at time zone 'UTC')::date as served_day,
  count(distinct viewer_id) as measured_viewers,
  count(*) as served,
  count(displayed_at) as displayed,
  count(responded_at) as responded,
  count(*) filter (where response = 'like') as liked,
  count(matched_at) as matched_exposures,
  round(count(displayed_at)::numeric / count(*), 4) as display_rate,
  round(count(*) filter (where response = 'like')::numeric / nullif(count(responded_at), 0), 4) as like_rate_among_responses
from reelationship_analytics.exposures
group by 1
having count(distinct viewer_id) >= 5;

create view reelationship_analytics.discovery_cohort_retention as
with activity as (
  select distinct viewer_id, date_trunc('week', displayed_at at time zone 'UTC')::date as week
  from reelationship_analytics.exposures where displayed_at is not null
), cohorts as (
  select viewer_id, min(week) as cohort_week from activity group by viewer_id
)
select cohort_week, count(*) as measured_viewers, count(a.viewer_id) as next_week_viewers,
  round(count(a.viewer_id)::numeric / count(*), 4) as next_week_retention
from cohorts c left join activity a on a.viewer_id = c.viewer_id and a.week = c.cohort_week + 7
where cohort_week + 14 <= date_trunc('week', now() at time zone 'UTC')::date
group by cohort_week
having count(*) >= 5;

create view reelationship_analytics.weekly_exposure_concentration as
with counts as (
  select date_trunc('week', displayed_at at time zone 'UTC')::date as week, target_id, count(*) as impressions
  from reelationship_analytics.exposures where displayed_at is not null group by 1, 2
), ranked as (
  select *, row_number() over (partition by week order by impressions desc, target_id) as rank,
    count(*) over (partition by week) as cards from counts
)
select week, count(*) as displayed_cards, sum(impressions) as impressions,
  round(sum(impressions) filter (where rank <= ceil(cards / 10.0)) / sum(impressions), 4) as top_decile_exposure_share
from ranked group by week having count(*) >= 10;

-- Group reciprocal directions during evaluation without exporting account IDs.
create view reelationship_analytics.recommendation_evaluation as
select dense_rank() over (order by least(viewer_id, target_id), greatest(viewer_id, target_id)) as pair_key,
  displayed_at, responded_at, film_overlap, ranked_film_overlap, genre_overlap,
  (response = 'like')::integer as liked
from reelationship_analytics.exposures
where responded_at is not null and feature_version = 1 and ranker_version = 'weighted-v1';

revoke all on all tables in schema reelationship_analytics from public, anon, authenticated;
revoke all on function reelationship_analytics.attribute_decision() from public, anon, authenticated;
revoke all on function public.set_discovery_measurement(boolean), public.serve_discovery_measurement(uuid),
  public.display_discovery_measurement(uuid, uuid) from public, anon, authenticated;
grant execute on function public.set_discovery_measurement(boolean), public.serve_discovery_measurement(uuid),
  public.display_discovery_measurement(uuid, uuid) to authenticated;
