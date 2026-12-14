alter table reelationship_discovery.decisions
  add column liked_film_id bigint,
  add column liked_film_title text,
  add constraint discovery_like_film_pair check (
    (liked_film_id is null and liked_film_title is null)
    or (decision = 'like' and liked_film_id is not null and liked_film_title is not null)
  );

create function public.like_discovery_film(card uuid, film bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  target uuid;
  film_title text;
  outcome text;
begin
  if viewer is null then return 'unavailable'; end if;
  select m.user_id, f.title into target, film_title
  from reelationship_discovery.active_members m
  join public.cinematic_favorite_movies f using (user_id)
  where m.card_id = card and f.tmdb_id = film and m.user_id <> viewer;
  if not found then return 'unavailable'; end if;

  outcome := public.respond_to_discovery(card, 'like');
  if outcome in ('like', 'matched') then
    update reelationship_discovery.decisions
    set liked_film_id = film, liked_film_title = film_title
    where viewer_id = viewer and target_id = target;
  end if;
  return outcome;
end;
$$;

create schema reelationship_chat;
revoke all on schema reelationship_chat from public, anon, authenticated;

create table reelationship_chat.threads (
  id uuid primary key default gen_random_uuid(),
  first_id uuid not null references reelationship_discovery.members (user_id) on delete cascade
    references public.cinematic_profiles (user_id) on delete cascade,
  second_id uuid not null references reelationship_discovery.members (user_id) on delete cascade
    references public.cinematic_profiles (user_id) on delete cascade,
  unique (first_id, second_id),
  check (first_id < second_id)
);
create index chat_threads_second_idx on reelationship_chat.threads (second_id);

create table reelationship_chat.messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references reelationship_chat.threads (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000 and body ~ '[^[:space:]]'),
  sent_at timestamptz not null default clock_timestamp(),
  unique (thread_id, sender_id, request_id)
);
create index chat_messages_thread_idx on reelationship_chat.messages (thread_id, id desc);
create index chat_messages_sender_idx on reelationship_chat.messages (sender_id);

create table reelationship_chat.film_options (
  thread_id uuid not null references reelationship_chat.threads (id) on delete cascade,
  movie_id bigint not null,
  title text not null,
  release_year text not null,
  poster_path text,
  position smallint not null check (position between 1 and 3),
  primary key (thread_id, movie_id),
  unique (thread_id, position)
);

create table reelationship_chat.votes (
  thread_id uuid not null,
  voter_id uuid not null references auth.users (id) on delete cascade,
  movie_id bigint not null,
  primary key (thread_id, voter_id),
  foreign key (thread_id, movie_id) references reelationship_chat.film_options (thread_id, movie_id) on delete cascade
);
create index chat_votes_voter_idx on reelationship_chat.votes (voter_id);
create index chat_votes_film_idx on reelationship_chat.votes (thread_id, movie_id);

alter table reelationship_chat.threads enable row level security;
alter table reelationship_chat.messages enable row level security;
alter table reelationship_chat.film_options enable row level security;
alter table reelationship_chat.votes enable row level security;
revoke all on all tables in schema reelationship_chat from public, anon, authenticated;
revoke all on all sequences in schema reelationship_chat from public, anon, authenticated;

-- The same pair locks as Discover serialize message writes with a block or an unmatch.
create function reelationship_chat.open_thread(card uuid)
returns reelationship_chat.threads
language plpgsql
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  partner uuid;
  thread reelationship_chat.threads;
begin
  if viewer is null or card is null then return null; end if;
  select user_id into partner from reelationship_discovery.members where card_id = card;
  if partner is null or partner = viewer then return null; end if;

  perform 1 from reelationship_discovery.members where user_id in (viewer, partner) order by user_id for update;
  if (select count(*) from reelationship_discovery.active_members where user_id in (viewer, partner)) <> 2
    or not exists (select 1 from reelationship_discovery.members where user_id = partner and card_id = card)
    or (select count(*) from reelationship_discovery.decisions d where d.decision = 'like'
      and ((d.viewer_id = viewer and d.target_id = partner) or (d.viewer_id = partner and d.target_id = viewer))) <> 2
    or exists (select 1 from reelationship_discovery.blocks b
      where (b.viewer_id = viewer and b.target_id = partner) or (b.viewer_id = partner and b.target_id = viewer)) then
    return null;
  end if;

  select * into thread from reelationship_chat.threads
  where first_id = least(viewer, partner) and second_id = greatest(viewer, partner);
  if found then return thread; end if;

  insert into reelationship_chat.threads (first_id, second_id)
  values (least(viewer, partner), greatest(viewer, partner)) returning * into thread;

  with choices as (
    select f.tmdb_id, min(f.position) as best_position, count(*) as shared_by,
      bool_or(f.tmdb_id in (select d.liked_film_id from reelationship_discovery.decisions d
        where (d.viewer_id = viewer and d.target_id = partner) or (d.viewer_id = partner and d.target_id = viewer))) as liked
    from public.cinematic_favorite_movies f where f.user_id in (viewer, partner) group by f.tmdb_id
  ), ranked as (
    select tmdb_id, row_number() over (order by liked desc nulls last, shared_by desc, best_position, tmdb_id) as position
    from choices
  )
  insert into reelationship_chat.film_options (thread_id, movie_id, title, release_year, poster_path, position)
  select thread.id, r.tmdb_id, f.title, f.release_year, f.poster_path, r.position
  from ranked r
  cross join lateral (
    select m.title, m.release_year, m.poster_path from public.cinematic_favorite_movies m
    where m.tmdb_id = r.tmdb_id and m.user_id in (viewer, partner) order by m.position, m.user_id limit 1
  ) f where r.position <= 3;
  return thread;
end;
$$;

create function public.read_match_conversation(card uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  thread reelationship_chat.threads := reelationship_chat.open_thread(card);
  partner uuid;
  my_pick bigint;
  their_pick bigint;
begin
  if thread.id is null then return null; end if;
  partner := case when thread.first_id = viewer then thread.second_id else thread.first_id end;
  select movie_id into my_pick from reelationship_chat.votes where thread_id = thread.id and voter_id = viewer;
  select movie_id into their_pick from reelationship_chat.votes where thread_id = thread.id and voter_id = partner;

  return jsonb_build_object(
    'name', (select display_name from reelationship_discovery.members where user_id = partner),
    'likedFilm', (select liked_film_title from reelationship_discovery.decisions where viewer_id = partner and target_id = viewer),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id::text, 'mine', m.sender_id = viewer,
      'body', m.body, 'sentAt', m.sent_at) order by m.id) from (
        select id, sender_id, body, sent_at from reelationship_chat.messages where thread_id = thread.id order by id desc limit 60
    ) m), '[]'::jsonb),
    'options', coalesce((select jsonb_agg(jsonb_build_object('id', f.movie_id, 'title', f.title,
      'year', f.release_year, 'poster', f.poster_path) order by f.position)
      from reelationship_chat.film_options f where f.thread_id = thread.id), '[]'::jsonb),
    'myPick', my_pick,
    'partnerVoted', their_pick is not null,
    'partnerPick', case when my_pick is not null then their_pick end
  );
end;
$$;

create function public.send_match_message(card uuid, message text, request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  thread reelationship_chat.threads;
begin
  if request_id is null or message is null or char_length(message) not between 1 and 1000
    or message !~ '[^[:space:]]' then return false; end if;
  thread := reelationship_chat.open_thread(card);
  if thread.id is null then return false; end if;

  insert into reelationship_chat.messages (thread_id, sender_id, request_id, body)
  values (thread.id, auth.uid(), request_id, message) on conflict do nothing;
  return true;
end;
$$;

create function public.vote_match_film(card uuid, film bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  thread reelationship_chat.threads := reelationship_chat.open_thread(card);
begin
  if thread.id is null then return false; end if;
  insert into reelationship_chat.votes (thread_id, voter_id, movie_id)
  select thread.id, auth.uid(), f.movie_id from reelationship_chat.film_options f
  where f.thread_id = thread.id and f.movie_id = film
  on conflict (thread_id, voter_id) do update set movie_id = excluded.movie_id;
  return found;
end;
$$;

create function public.unmatch_discovery(card uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  thread reelationship_chat.threads := reelationship_chat.open_thread(card);
begin
  if thread.id is null then return false; end if;
  update reelationship_discovery.decisions set decision = 'pass', liked_film_id = null, liked_film_title = null
  where (viewer_id = thread.first_id and target_id = thread.second_id)
    or (viewer_id = thread.second_id and target_id = thread.first_id);
  delete from reelationship_chat.threads where id = thread.id;
  return true;
end;
$$;

revoke all on function reelationship_chat.open_thread(uuid) from public, anon, authenticated;
revoke all on function public.like_discovery_film(uuid, bigint), public.read_match_conversation(uuid),
  public.send_match_message(uuid, text, uuid), public.vote_match_film(uuid, bigint), public.unmatch_discovery(uuid)
  from public, anon, authenticated;
grant execute on function public.like_discovery_film(uuid, bigint), public.read_match_conversation(uuid),
  public.send_match_message(uuid, text, uuid), public.vote_match_film(uuid, bigint), public.unmatch_discovery(uuid)
  to authenticated;
