"use server";

import { alignmentLevel } from "@/lib/compatibility/alignment-level";
import { scoreTaste } from "@/lib/compatibility/score";
import { createSupabase } from "@/lib/supabase";
import type { DiscoveryCard, DiscoveryResult, DiscoveryState } from "./types";

type Supabase = NonNullable<Awaited<ReturnType<typeof createSupabase>>>;
type DiscoverySnapshot = Exclude<DiscoveryState, { status: "active" }>
  | { status: "active"; self: DiscoveryCard; candidates: DiscoveryCard[]; matches: DiscoveryCard[] };

const unavailable: DiscoveryState = { status: "unavailable" };
const cardId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const responseMessages: Partial<Record<string, string>> = {
  like: "Like sent.",
  pass: "Passed.",
  matched: "It’s a mutual match. Find it under Matches.",
  block: "Profile blocked.",
  report: "Report submitted and profile blocked.",
  recorded: "You already responded to that profile.",
  unavailable: "That profile is no longer available to you.",
};

function taste(card: DiscoveryCard) {
  return { movies: card.movies, genres: card.genres, directors: [], characters: [] };
}

async function readDiscovery(supabase: Supabase): Promise<DiscoveryResult> {
  const { data, error } = await supabase.rpc("read_discovery");
  if (error || !data) return { state: unavailable };
  const snapshot = data as DiscoverySnapshot;
  if (snapshot.status === "ready" || snapshot.status === "ineligible") {
    const { data: measurement } = await supabase.rpc("serve_discovery_measurement", { card: null });
    return {
      state: snapshot,
      measurement: snapshot.status === "ready" || measurement?.enabled === true ? measurement?.enabled : undefined,
    };
  }
  if (snapshot.status !== "active") return { state: snapshot };

  const viewer = taste(snapshot.self);
  const ranked = snapshot.candidates.map((card) => ({ card, score: scoreTaste(viewer, taste(card), "weighted") }));
  ranked.sort((left, right) => (right.score.score ?? -1) - (left.score.score ?? -1)
    || left.card.id.localeCompare(right.card.id));
  const first = ranked[0];
  const { data: measurement } = await supabase.rpc("serve_discovery_measurement", { card: first?.card.id ?? null });

  return {
    measurement: measurement?.enabled,
    state: {
      status: "active",
      self: snapshot.self,
      matches: snapshot.matches,
      candidate: first ? {
        ...first.card,
        alignment: alignmentLevel(first.score.score),
        shared: first.score.breakdown.flatMap(({ shared }) => shared).slice(0, 4),
        exposure: measurement?.exposure ?? undefined,
      } : null,
    },
  };
}

async function discoverySession() {
  const supabase = await createSupabase();
  if (!supabase) return { state: unavailable } as const;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { state: { status: "sign-in" } satisfies DiscoveryState } as const;
  return { supabase } as const;
}

export async function loadDiscovery(): Promise<DiscoveryResult> {
  const session = await discoverySession();
  return session.supabase ? readDiscovery(session.supabase) : { state: session.state };
}

async function recordDisplay(supabase: Supabase, exposure: string, card: string) {
  await supabase.rpc("display_discovery_measurement", { exposure, card });
}

export async function displayDiscoveryCard(exposure: string, card: string) {
  if (typeof exposure !== "string" || typeof card !== "string" || !cardId.test(exposure) || !cardId.test(card)) return;
  const supabase = await createSupabase();
  if (supabase) await recordDisplay(supabase, exposure, card);
}

export async function updateDiscovery(_previous: DiscoveryResult | null, form: FormData): Promise<DiscoveryResult> {
  const session = await discoverySession();
  const { supabase } = session;
  if (!supabase) return { state: session.state };

  const intent = form.get("intent");
  let message: string | undefined;

  if (intent === "join" || intent === "pause") {
    const name = form.get("name");
    if (intent === "join" && (form.get("consent") !== "on" || typeof name !== "string")) {
      message = "Confirm the profile details you want to share.";
    } else {
      const { data, error } = await supabase.rpc("set_discovery_visibility", { name: intent === "pause" ? null : name });
      message = data && !error
        ? (intent === "pause" ? "Discovery paused." : "Your profile is visible in the beta.")
        : "Could not change your discovery visibility. Check your saved profile and try again.";
    }
  } else if (intent === "share-measurement" || intent === "stop-measurement") {
    const enabled = intent === "share-measurement";
    const { data, error } = await supabase.rpc("set_discovery_measurement", { enabled });
    message = data && !error
      ? (enabled ? "Discovery measurement is on." : "Discovery measurement is off and your measurement rows were removed.")
      : "Could not update your measurement preference. Please try again.";
  } else if (intent === "like" || intent === "pass" || intent === "block" || intent === "report") {
    const card = form.get("card");
    if (typeof card !== "string" || !cardId.test(card)) {
      message = "That profile is no longer available to you.";
    } else {
      const exposure = form.get("exposure");
      if ((intent === "like" || intent === "pass") && typeof exposure === "string" && cardId.test(exposure)) {
        await recordDisplay(supabase, exposure, card);
      }
      const reason = form.get("reason");
      const film = form.get("film");
      const filmId = typeof film === "string" && /^\d+$/.test(film) ? Number(film) : 0;
      const { data, error } = intent === "like" && Number.isSafeInteger(filmId) && filmId > 0
        ? await supabase.rpc("like_discovery_film", { card, film: filmId })
        : await supabase.rpc("respond_to_discovery", {
          card,
          response: intent,
          report_reason: intent === "report" && typeof reason === "string" ? reason : null,
        });
      message = error ? "Could not save your response. Refresh and try again." : responseMessages[data];
    }
  }

  return { ...await readDiscovery(supabase), message };
}
