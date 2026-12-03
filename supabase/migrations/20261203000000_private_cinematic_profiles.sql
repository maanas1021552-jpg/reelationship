create table public.cinematic_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  genres jsonb not null default '[]' check (jsonb_typeof(genres) = 'array' and jsonb_array_length(genres) <= 30),
  characters jsonb not null default '[]' check (jsonb_typeof(characters) = 'array' and jsonb_array_length(characters) <= 100),
  directors jsonb not null default '[]' check (jsonb_typeof(directors) = 'array' and jsonb_array_length(directors) <= 30),
  hot_take text not null default '' check (char_length(hot_take) <= 280),
  movie_night text not null default '' check (char_length(movie_night) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cinematic_favorite_movies (
  user_id uuid not null references public.cinematic_profiles (user_id) on delete cascade,
  position smallint not null check (position between 1 and 4),
  tmdb_id bigint not null check (tmdb_id between 1 and 9007199254740991),
  title text not null check (char_length(title) between 1 and 500),
  release_year text not null check (release_year ~ '^([0-9]{4})?$'),
  poster_path text check (poster_path ~* '^/[a-z0-9_-]{1,200}\.(jpg|jpeg|png|webp)$'),
  primary key (user_id, position),
  unique (user_id, tmdb_id)
);

alter table public.cinematic_profiles enable row level security;
alter table public.cinematic_favorite_movies enable row level security;

revoke all on public.cinematic_profiles, public.cinematic_favorite_movies from public, anon, authenticated;
grant select, delete on public.cinematic_profiles to authenticated;
grant select on public.cinematic_favorite_movies to authenticated;

create policy "Read own cinematic profile" on public.cinematic_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Delete own cinematic profile" on public.cinematic_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Read own favorite movies" on public.cinematic_favorite_movies
  for select to authenticated using ((select auth.uid()) = user_id);

-- The owner role can update both tables atomically. The identity is always
-- derived from the verified request; callers cannot submit a user ID.
create function public.save_cinematic_profile(profile jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  selections jsonb := profile -> 'movies';
  preference record;
begin
  if owner_id is null or (auth.jwt() #> '{user_metadata,adult_attested}') is distinct from 'true'::jsonb then
    raise exception 'An authenticated adult account is required' using errcode = '42501';
  end if;
  if profile is null or octet_length(profile::text) > 65536
    or jsonb_typeof(selections) is distinct from 'array'
    or jsonb_array_length(selections) <> 4 then
    raise exception 'Exactly four movies are required' using errcode = '22023';
  end if;

  for preference in
    select * from (values ('genres', 30), ('characters', 100), ('directors', 30)) as kinds(field, maximum)
  loop
    if jsonb_typeof(profile -> preference.field) is distinct from 'array'
      or jsonb_array_length(profile -> preference.field) > preference.maximum
      or exists (
        select 1 from jsonb_array_elements(profile -> preference.field) as entries(item)
        where jsonb_typeof(item -> 'name') is distinct from 'string'
          or char_length(item ->> 'name') not between 1 and 500
          or case when preference.field = 'characters' then
            jsonb_typeof(item -> 'id') is distinct from 'string'
            or (item ->> 'id') !~ '^[a-zA-Z0-9_-]{1,100}$'
          else
            jsonb_typeof(item -> 'id') is distinct from 'number'
            or (item ->> 'id') !~ '^[1-9][0-9]{0,15}$'
          end
      ) then
      raise exception 'Invalid profile preferences' using errcode = '22023';
    end if;
  end loop;

  insert into public.cinematic_profiles (user_id, genres, characters, directors, hot_take, movie_night)
  values (owner_id, profile -> 'genres', profile -> 'characters', profile -> 'directors',
    coalesce(profile ->> 'hotTake', ''), coalesce(profile ->> 'movieNight', ''))
  on conflict (user_id) do update set
    genres = excluded.genres, characters = excluded.characters, directors = excluded.directors,
    hot_take = excluded.hot_take, movie_night = excluded.movie_night, updated_at = now();

  delete from public.cinematic_favorite_movies where user_id = owner_id;
  insert into public.cinematic_favorite_movies (user_id, position, tmdb_id, title, release_year, poster_path)
  select owner_id, ordinal::smallint, (movie ->> 'id')::bigint,
    movie ->> 'title', movie ->> 'year', movie ->> 'poster'
  from jsonb_array_elements(selections) with ordinality as selected(movie, ordinal);
end;
$$;

revoke all on function public.save_cinematic_profile(jsonb) from public, anon, authenticated;
grant execute on function public.save_cinematic_profile(jsonb) to authenticated;
