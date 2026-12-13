-- Run against a disposable local Supabase database after applying both migrations.
begin;

create function pg_temp.test_id(number integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(number::text, 12, '0'))::uuid;
$$;

create function pg_temp.as_user(number integer) returns text language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.test_id(number), 'user_metadata', jsonb_build_object('adult_attested', true)
  )::text, true);
$$;

create function pg_temp.expect(ok boolean, message text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception '%', message; end if;
end;
$$;

create function pg_temp.test_profile() returns jsonb language sql stable as $$
  select '{"movies":[
    {"id":101,"title":"One","year":"2001","poster":null},
    {"id":102,"title":"Two","year":"2002","poster":null},
    {"id":103,"title":"Three","year":"2003","poster":null},
    {"id":104,"title":"Four","year":"2004","poster":null}
  ],"genres":[{"id":18,"name":"Drama","private":"internal"}],"characters":[],"directors":[],
  "hotTake":"Private hot take","movieNight":"Private note"}'::jsonb;
$$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
select pg_temp.test_id(i), 'discovery' || i || '@example.test', case when i <> 5 then now() end,
  jsonb_build_object('adult_attested', i <> 6)
from generate_series(1, 6) i;

insert into reelationship_discovery.members (user_id, card_id)
select pg_temp.test_id(i), pg_temp.test_id(i + 10) from generate_series(1, 6) i where i <> 4;

set local role anon;
do $$
begin
  begin
    perform public.read_discovery();
    raise exception 'Anonymous caller could execute discovery RPC';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
select pg_temp.as_user(4);
select public.save_cinematic_profile(pg_temp.test_profile());
select pg_temp.expect(public.read_discovery()->>'status' = 'invite', 'Uninvited user could view discovery');
select pg_temp.expect(not public.set_discovery_visibility('Uninvited'), 'Uninvited user could publish');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(11), 'like') = 'unavailable', 'Uninvited user could like');

select pg_temp.as_user(5);
select pg_temp.expect(public.read_discovery()->>'status' = 'ineligible', 'Unconfirmed user could enter');
select pg_temp.expect(not public.set_discovery_visibility('Unconfirmed'), 'Unconfirmed user could publish');
select pg_temp.as_user(6);
select pg_temp.expect(public.read_discovery()->>'status' = 'ineligible', 'User without adult attestation could enter');

select pg_temp.as_user(1);
select pg_temp.expect(public.read_discovery()->>'status' = 'profile', 'User could enter without a saved profile');
select public.save_cinematic_profile(pg_temp.test_profile());
select pg_temp.expect(public.read_discovery()->>'status' = 'ready', 'Saved profile should require opt-in');
select pg_temp.expect(public.set_discovery_visibility('  Riley  '), 'First user could not opt in');
select pg_temp.expect(public.read_discovery() #>> '{self,name}' = 'Riley', 'Display name was not trimmed');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(11), 'like') = 'unavailable', 'Viewer could like self');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(12), 'like') = 'unavailable', 'Viewer could like opted-out user');
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'candidates') = 0, 'An opted-out account was visible');

select pg_temp.as_user(2);
select public.save_cinematic_profile(pg_temp.test_profile());
select pg_temp.expect(public.set_discovery_visibility('Alex'), 'Second user could not opt in');

select pg_temp.as_user(3);
select public.save_cinematic_profile(pg_temp.test_profile());
select pg_temp.expect(public.set_discovery_visibility('Morgan'), 'Third user could not opt in');

select pg_temp.as_user(1);
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(2), 'like') = 'unavailable', 'An account ID could be used in place of a card ID');
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'candidates') = 2, 'Discovery did not only return the two eligible candidates');
select pg_temp.expect(public.read_discovery() #>> '{candidates,0,id}' = pg_temp.test_id(12)::text, 'Discovery did not use the public card identifier');
select pg_temp.expect(public.read_discovery() #>> '{candidates,0,movies,0,title}' = 'One', 'Movies were not returned in the saved order');
select pg_temp.expect(public.read_discovery() #> '{candidates,0,genres,0}' = '{"id":18,"name":"Drama"}'::jsonb, 'Genre projection leaked private keys');
select pg_temp.expect(public.read_discovery()::text not like '%Private hot take%', 'Discovery exposed a private prompt');
select pg_temp.expect(not exists (select from public.cinematic_profiles where user_id = pg_temp.test_id(2)), 'Discovery expanded private table visibility');
do $$
begin
  begin
    perform * from reelationship_discovery.decisions;
    raise exception 'Authenticated role could read raw decisions';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from reelationship_discovery.reports;
    raise exception 'Authenticated role could read moderator reports';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(13), 'pass') = 'pass', 'Pass was not saved');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(12), 'like') = 'like', 'First like was not saved');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(12), 'pass') = 'recorded', 'Second action could overwrite a decision');
select pg_temp.expect(public.read_discovery()->'matches' = '[]'::jsonb, 'Unilateral like produced a match');
select pg_temp.expect(public.read_discovery()->'candidates' = '[]'::jsonb, 'Reviewed accounts returned to the feed');

select pg_temp.as_user(2);
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(11), 'like') = 'matched', 'Reciprocal like did not produce a match');
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'matches') = 1, 'Second user could not see mutual match');

select pg_temp.as_user(1);
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'matches') = 1, 'First user could not see mutual match');
select pg_temp.expect(public.set_discovery_visibility(null), 'User could not pause discovery');
select pg_temp.expect(public.read_discovery()->>'status' = 'ready', 'Paused user could still load matches');

select pg_temp.as_user(2);
select pg_temp.expect(public.read_discovery()->'matches' = '[]'::jsonb, 'Paused match still appeared');
select pg_temp.as_user(1);
select pg_temp.expect(public.set_discovery_visibility('Riley'), 'Paused user could not rejoin');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(12), 'report', 'unknown') = 'unavailable', 'Invalid report was accepted');
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'matches') = 1, 'Invalid report changed the relationship');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(12), 'report', 'harassment') = 'report', 'Report was not accepted');
select pg_temp.expect(public.read_discovery()->'matches' = '[]'::jsonb, 'Report did not remove the match');

select pg_temp.as_user(2);
select pg_temp.expect(public.read_discovery()->'matches' = '[]'::jsonb, 'Blocked user could see the previous match');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(11), 'like') = 'unavailable', 'Blocked user was allowed to interact');
select pg_temp.expect(public.respond_to_discovery(pg_temp.test_id(13), 'block') = 'block', 'Independent block was not accepted');
select pg_temp.expect(public.read_discovery()->'candidates' = '[]'::jsonb, 'Blocked card remained in candidates');

select pg_temp.as_user(3);
select pg_temp.expect(jsonb_array_length(public.read_discovery()->'candidates') = 1, 'Block did not remove visibility in both directions');
delete from public.cinematic_profiles where user_id = pg_temp.test_id(3);
select pg_temp.expect(public.read_discovery()->>'status' = 'profile', 'Profile deletion did not hide the card');
select public.save_cinematic_profile(pg_temp.test_profile());
select pg_temp.expect(public.read_discovery()->>'status' = 'ready', 'Recreated profile was published without consent');

reset role;
select pg_temp.expect((select reason from reelationship_discovery.reports where viewer_id = pg_temp.test_id(1)
  and target_id = pg_temp.test_id(2)) = 'harassment', 'Report did not reach the moderation queue');
select pg_temp.expect((select count(*) from reelationship_discovery.reports) = 1, 'Invalid or standalone block created a report');
delete from reelationship_discovery.members where user_id = pg_temp.test_id(2);
set local role authenticated;
select pg_temp.as_user(2);
select pg_temp.expect(public.read_discovery()->>'status' = 'invite', 'Revoked account retained access');
select pg_temp.expect(not public.set_discovery_visibility('Alex'), 'Revoked account could rejoin');

rollback;
