-- Run against a disposable local Supabase database after applying the migration.
begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","user_metadata":{"adult_attested":true}}', true);

do $$
declare
  profile jsonb := '{
    "movies": [
      {"id": 101, "title": "First", "year": "2000", "poster": "/first.jpg"},
      {"id": 102, "title": "Second", "year": "", "poster": null},
      {"id": 103, "title": "Third", "year": "2002", "poster": null},
      {"id": 104, "title": "Fourth", "year": "2003", "poster": null}
    ],
    "genres": [{"id": 18, "name": "Drama"}],
    "characters": [{"id": "credit_1", "name": "Example"}],
    "directors": [{"id": 55, "name": "Example Director"}],
    "hotTake": "First draft",
    "movieNight": ""
  }';
begin
  perform public.save_cinematic_profile(profile);
  if (select array_agg(tmdb_id order by position) from public.cinematic_favorite_movies)
    is distinct from array[101, 102, 103, 104]::bigint[] then
    raise exception 'Expected four favorite movies in submitted order';
  end if;

  perform public.save_cinematic_profile(jsonb_set(profile, '{hotTake}', '"Updated"'));
  begin
    perform public.save_cinematic_profile(jsonb_set(profile, '{movies,1,id}', '101'));
    raise exception 'Duplicate films were accepted';
  exception when unique_violation then
    null;
  end;

  if (select hot_take from public.cinematic_profiles) is distinct from 'Updated'
    or (select count(*) from public.cinematic_favorite_movies) <> 4 then
    raise exception 'The failed save did not roll back both tables';
  end if;

  begin
    perform public.save_cinematic_profile(jsonb_set(profile, '{movies}', '[]'));
    raise exception 'An incomplete top four was accepted';
  exception when invalid_parameter_value then
    null;
  end;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","user_metadata":{"adult_attested":false}}', true);

do $$
begin
  if exists (select from public.cinematic_profiles)
    or exists (select from public.cinematic_favorite_movies) then
    raise exception 'Another user could read a private profile';
  end if;
  delete from public.cinematic_profiles;
  if found then raise exception 'Another user could delete a private profile'; end if;

  begin
    perform public.save_cinematic_profile('{}');
    raise exception 'Account without adult attestation could use save';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","user_metadata":{"adult_attested":true}}', true);

do $$
begin
  delete from public.cinematic_profiles;
  if not found then raise exception 'Owner could not delete profile'; end if;
  if exists (select from public.cinematic_favorite_movies) then
    raise exception 'Deleting a profile did not remove its films';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform * from public.cinematic_profiles;
    raise exception 'Anonymous role could query private profiles';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.save_cinematic_profile('{}');
    raise exception 'Anonymous role could execute the save function';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

rollback;
