-- Run against a disposable database with all reelationship migrations applied.
begin;

create function pg_temp.chat_id(number integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-b000-' || lpad(number::text, 12, '0'))::uuid;
$$;

create function pg_temp.chat_user(number integer) returns text language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.chat_id(number), 'user_metadata', jsonb_build_object('adult_attested', true)
  )::text, true);
$$;

create function pg_temp.expect_chat(ok boolean, message text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception '%', message; end if;
end;
$$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
select pg_temp.chat_id(i), 'chat' || i || '@example.test', now(), '{"adult_attested":true}'::jsonb from generate_series(1,4) i;

insert into public.cinematic_profiles (user_id)
select pg_temp.chat_id(i) from generate_series(1,4) i;

insert into public.cinematic_favorite_movies (user_id, position, tmdb_id, title, release_year)
select pg_temp.chat_id(i), position, i * 100 + position, 'Test film ' || (i * 100 + position), '2000'
from generate_series(1,4) i cross join generate_series(1,4) position;

insert into reelationship_discovery.members (user_id, card_id, profile_id, display_name)
select pg_temp.chat_id(i), pg_temp.chat_id(i + 100), pg_temp.chat_id(i), 'Person ' || i from generate_series(1,4) i;

set local role authenticated;
select pg_temp.chat_user(1);
select pg_temp.expect_chat(public.like_discovery_film(pg_temp.chat_id(102), 999) = 'unavailable', 'An invalid film recorded a like');
select pg_temp.expect_chat(public.like_discovery_film(pg_temp.chat_id(102), 202) = 'like', 'Film-specific like failed');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102)) is null, 'A one-sided like opened chat');
select pg_temp.expect_chat(not public.send_match_message(pg_temp.chat_id(102), 'Too soon', pg_temp.chat_id(201)), 'One-sided like could message');

select pg_temp.chat_user(2);
select pg_temp.expect_chat(public.respond_to_discovery(pg_temp.chat_id(101), 'like') = 'matched', 'Reciprocal like failed');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(101))->>'likedFilm' = 'Test film 202', 'Received film like was not shown');
select pg_temp.expect_chat(jsonb_array_length(public.read_match_conversation(pg_temp.chat_id(101))->'options') = 3, 'Movie options did not initialize');
select pg_temp.expect_chat(not public.send_match_message(pg_temp.chat_id(101), repeat('x', 1001), pg_temp.chat_id(201)), 'Oversized message was accepted');
select pg_temp.expect_chat(not public.send_match_message(pg_temp.chat_id(101), E'\n\t ', pg_temp.chat_id(201)), 'Blank message was accepted');
select pg_temp.expect_chat(public.send_match_message(pg_temp.chat_id(101), 'A private first message', pg_temp.chat_id(201)), 'Matched user could not send');
select pg_temp.expect_chat(public.send_match_message(pg_temp.chat_id(101), 'A private first message', pg_temp.chat_id(201)), 'Retry should succeed without inserting again');
select pg_temp.expect_chat(jsonb_array_length(public.read_match_conversation(pg_temp.chat_id(101))->'messages') = 1, 'Retry duplicated the message');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(101)) #>> '{messages,0,mine}' = 'true', 'Own message had the wrong actor');
select pg_temp.expect_chat(not public.vote_match_film(pg_temp.chat_id(101), 999), 'Film outside the ballot was accepted');
select pg_temp.expect_chat(public.vote_match_film(pg_temp.chat_id(101), 202), 'First vote failed');

select pg_temp.chat_user(1);
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102)) #>> '{messages,0,mine}' = 'false', 'Partner message had the wrong actor');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102))->>'partnerVoted' = 'true'
  and public.read_match_conversation(pg_temp.chat_id(102))->>'partnerPick' is null, 'Partner vote was revealed too early');
select pg_temp.expect_chat(public.vote_match_film(pg_temp.chat_id(102), 202), 'Second vote failed');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102))->>'partnerPick' = '202', 'Shared pick did not reveal');

select pg_temp.chat_user(3);
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102)) is null, 'A nonparticipant could read the conversation');
select pg_temp.expect_chat(not public.vote_match_film(pg_temp.chat_id(102), 202), 'A nonparticipant could vote');
do $$
begin
  begin
    perform * from reelationship_chat.messages;
    raise exception 'Authenticated user could read the raw message table';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select pg_temp.chat_user(1);
select pg_temp.expect_chat(public.set_discovery_visibility(null), 'Could not pause test profile');
select pg_temp.chat_user(2);
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(101)) is null, 'Paused match could still read messages');
select pg_temp.chat_user(1);
select pg_temp.expect_chat(public.set_discovery_visibility('Person 1'), 'Could not resume test profile');
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(102))->>'partnerPick' = '202', 'Resuming lost the shared vote');
select pg_temp.expect_chat(public.unmatch_discovery(pg_temp.chat_id(102)), 'Unmatch failed');
select pg_temp.expect_chat(public.read_discovery()->'matches' = '[]'::jsonb, 'Unmatched conversation was still listed');

select pg_temp.chat_user(2);
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(101)) is null, 'Unmatched partner could still read messages');
select pg_temp.expect_chat(public.respond_to_discovery(pg_temp.chat_id(103), 'like') = 'like', 'Second pairing failed');
select pg_temp.chat_user(3);
select pg_temp.expect_chat(public.respond_to_discovery(pg_temp.chat_id(102), 'like') = 'matched', 'Second pairing did not match');
select pg_temp.expect_chat(public.send_match_message(pg_temp.chat_id(102), 'Second thread', pg_temp.chat_id(202)), 'Could not write second thread');
select pg_temp.expect_chat(public.respond_to_discovery(pg_temp.chat_id(102), 'report', 'harassment') = 'report', 'Could not report second thread');
select pg_temp.chat_user(2);
select pg_temp.expect_chat(public.read_match_conversation(pg_temp.chat_id(103)) is null, 'Blocked partner could still read the chat');
select pg_temp.expect_chat(not public.send_match_message(pg_temp.chat_id(103), 'Blocked', pg_temp.chat_id(203)), 'Blocked partner could still send');

reset role;
select pg_temp.expect_chat((select count(*) = 1 and min(body) = 'Second thread' from reelationship_chat.messages), 'Unmatched message data was retained');
delete from public.cinematic_profiles where user_id = pg_temp.chat_id(2);
select pg_temp.expect_chat(not exists (select 1 from reelationship_chat.messages), 'Profile deletion left message content behind');
rollback;
