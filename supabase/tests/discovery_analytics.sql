-- Run on a disposable database after applying all three migrations.
begin;

create function pg_temp.id(number integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-9000-' || lpad(number::text, 12, '0'))::uuid;
$$;

create function pg_temp.as_user(number integer) returns text language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.id(number), 'user_metadata', jsonb_build_object('adult_attested', true)
  )::text, true);
$$;

create function pg_temp.expect(ok boolean, message text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception '%', message; end if;
end;
$$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
select pg_temp.id(i), 'measurement' || i || '@example.test', now(), '{"adult_attested":true}'::jsonb
from generate_series(1, 21) i;

insert into public.cinematic_profiles (user_id, genres)
select pg_temp.id(i), case when i = 1 then '[{"id":18,"name":"Drama"},{"id":35,"name":"Comedy"}]'::jsonb
  else '[{"id":35,"name":"Comedy"},{"id":53,"name":"Thriller"}]'::jsonb end
from generate_series(1, 21) i;

insert into public.cinematic_favorite_movies (user_id, position, tmdb_id, title, release_year)
select pg_temp.id(i), position, films.movie, 'Test film', '2000'
from (values (1, array[101,102,103,104]), (2, array[105,101,106,102]), (3, array[107,108,109,110])) as profiles(i, movies)
cross join lateral unnest(movies) with ordinality as films(movie, position);

insert into reelationship_discovery.members (user_id, card_id, profile_id, display_name)
select pg_temp.id(i), pg_temp.id(i + 100), pg_temp.id(i), 'Test account ' || i
from generate_series(1, 20) i;

set local role authenticated;
select pg_temp.as_user(21);
select pg_temp.expect(not public.set_discovery_measurement(true), 'Uninvited user enabled measurement');
select pg_temp.as_user(1);
select pg_temp.expect(public.serve_discovery_measurement(pg_temp.id(102))->>'enabled' = 'false', 'Measurement defaulted to on');
select pg_temp.expect(public.set_discovery_measurement(true), 'Viewer could not opt in');
select pg_temp.expect(public.serve_discovery_measurement(pg_temp.id(102))->>'exposure' is null, 'One-sided consent created an exposure');

select pg_temp.as_user(2);
select pg_temp.expect(public.set_discovery_measurement(true), 'Candidate could not opt in');
select pg_temp.as_user(1);
select set_config('test.measurement_event', public.serve_discovery_measurement(pg_temp.id(102))->>'exposure', true);
select pg_temp.expect(public.serve_discovery_measurement(pg_temp.id(102))->>'exposure' = current_setting('test.measurement_event'),
  'Refresh duplicated a recommendation exposure');
select public.display_discovery_measurement(current_setting('test.measurement_event')::uuid, pg_temp.id(103));
select pg_temp.as_user(2);
select public.display_discovery_measurement(current_setting('test.measurement_event')::uuid, pg_temp.id(102));

reset role;
select pg_temp.expect((select displayed_at is null from reelationship_analytics.exposures),
  'Wrong candidate or wrong viewer could confirm an impression');
select pg_temp.expect((select abs(film_overlap - 1.0 / 3) < .00001
  and ranked_film_overlap = .25 and abs(genre_overlap - 1.0 / 3) < .00001
  from reelationship_analytics.exposures), 'Point-in-time features differed from overlap definitions');

set local role authenticated;
select pg_temp.as_user(1);
select public.display_discovery_measurement(current_setting('test.measurement_event')::uuid, pg_temp.id(102));
select public.display_discovery_measurement(current_setting('test.measurement_event')::uuid, pg_temp.id(102));
select pg_temp.expect(public.respond_to_discovery(pg_temp.id(102), 'like') = 'like', 'First test like failed');
select pg_temp.as_user(2);
select public.display_discovery_measurement((public.serve_discovery_measurement(pg_temp.id(101))->>'exposure')::uuid, pg_temp.id(101));
select pg_temp.expect(public.respond_to_discovery(pg_temp.id(101), 'like') = 'matched', 'Reciprocal test like failed');

select pg_temp.as_user(3);
select pg_temp.expect(public.set_discovery_measurement(true), 'Third account could not opt in');
select public.serve_discovery_measurement(pg_temp.id(101));
select pg_temp.expect(public.respond_to_discovery(pg_temp.id(101), 'pass') = 'pass', 'Unmeasured pass failed');
do $$
begin
  begin
    perform * from reelationship_analytics.recommendation_evaluation;
    raise exception 'An authenticated account could read analytics rows';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
select pg_temp.expect((select count(*) = 2 and count(distinct pair_key) = 1 and min(liked) = 1
  from reelationship_analytics.recommendation_evaluation), 'Evaluation leaked an unconfirmed impression or split reciprocal pairs');
select pg_temp.expect((select count(matched_at) = 2 from reelationship_analytics.exposures), 'Matches were not attributed to both viewed likes');
select pg_temp.expect(not exists (select from reelationship_analytics.daily_discovery_funnel), 'Small measurement cohorts were disclosed');

set local role authenticated;
select pg_temp.as_user(1);
select pg_temp.expect(public.set_discovery_measurement(false), 'Viewer could not opt out');
reset role;
select pg_temp.expect(not exists (select from reelationship_analytics.exposures), 'Opt-out did not remove exposure rows in both directions');
delete from public.cinematic_profiles where user_id = pg_temp.id(3);
select pg_temp.expect(not exists (select from reelationship_analytics.consents where user_id = pg_temp.id(3)), 'Deleted profile retained measurement consent');

-- Seed a clearly synthetic cohort with a fully observed following week.
insert into reelationship_analytics.consents (user_id) select pg_temp.id(i) from generate_series(10, 20) i;
insert into reelationship_analytics.exposures (viewer_id, target_id, film_overlap, ranked_film_overlap,
  served_at, displayed_at, response, responded_at)
select pg_temp.id(i), pg_temp.id(i + 1), 0, 0, cohort.day, cohort.day,
  case when i % 2 = 0 then 'like' else 'pass' end, cohort.day
from generate_series(10, 19) i cross join lateral (select date_trunc('week', now(), 'UTC') - interval '4 weeks' as day) cohort;

insert into reelationship_analytics.exposures (viewer_id, target_id, film_overlap, ranked_film_overlap, served_at, displayed_at)
select pg_temp.id(i), pg_temp.id(20), 0, 0, cohort.day, cohort.day
from generate_series(10, 14) i cross join lateral (select date_trunc('week', now(), 'UTC') - interval '3 weeks' as day) cohort;

select pg_temp.expect((select displayed = 10 and responded = 10 and liked = 5 and like_rate_among_responses = .5
  from reelationship_analytics.daily_discovery_funnel order by served_day limit 1), 'Funnel counts or rates are incorrect');
select pg_temp.expect((select measured_viewers = 10 and next_week_viewers = 5 and next_week_retention = .5
  from reelationship_analytics.discovery_cohort_retention), 'Cohort retention is incorrect');
select pg_temp.expect((select displayed_cards = 10 and top_decile_exposure_share = .1
  from reelationship_analytics.weekly_exposure_concentration), 'Exposure concentration is incorrect');

rollback;
