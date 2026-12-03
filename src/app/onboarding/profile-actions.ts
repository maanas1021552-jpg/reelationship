"use server";

import { createSupabase, supabaseConfigured } from "@/lib/supabase";
import type { Profile } from "./types";

type Result = { message: string; profile?: Profile; accountRequired?: boolean };

async function profileSession() {
  const supabase = await createSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  return user ? { supabase, user } : null;
}

function unavailable(): Result {
  return supabaseConfigured()
    ? { message: "Sign in to access your private profile.", accountRequired: true }
    : { message: "Connect Supabase using the README setup steps to save to an account." };
}

export async function loadProfile(): Promise<Result> {
  const session = await profileSession();
  if (!session) return unavailable();

  const { data, error } = await session.supabase.from("cinematic_profiles")
    .select("genres, characters, directors, hot_take, movie_night, cinematic_favorite_movies(position, tmdb_id, title, release_year, poster_path)")
    .eq("user_id", session.user.id).maybeSingle();

  if (error) return { message: "Could not load your saved profile. Please try again." };
  if (!data) return { message: "There is no saved profile on this account yet." };

  return {
    message: "Loaded your saved profile.",
    profile: {
      movies: data.cinematic_favorite_movies.sort((a, b) => a.position - b.position).map((movie) => ({
        id: movie.tmdb_id, title: movie.title, year: movie.release_year, poster: movie.poster_path,
      })),
      genres: data.genres,
      characters: data.characters,
      directors: data.directors,
      hotTake: data.hot_take,
      movieNight: data.movie_night,
    },
  };
}

export async function saveProfile(profile: Profile): Promise<Result> {
  const session = await profileSession();
  if (!session) return unavailable();

  if (!Array.isArray(profile?.movies) || profile.movies.length !== 4 ||
    new Set(profile.movies.map((movie) => movie?.id)).size !== 4) {
    return { message: "Choose four different movies before saving." };
  }

  const { error } = await session.supabase.rpc("save_cinematic_profile", { profile });
  if (error?.code === "42501") return { message: "The account must confirm that you are at least 18 before saving." };
  if (error) return { message: "Could not save your profile. Check your selections and try again." };
  return { message: "Your private profile is saved to your account." };
}

export async function deleteProfile(): Promise<string> {
  const session = await profileSession();
  if (!session) return unavailable().message;

  const { error } = await session.supabase.from("cinematic_profiles").delete().eq("user_id", session.user.id);
  return error ? "Could not delete your saved profile. Please try again." : "Your saved profile was deleted.";
}
