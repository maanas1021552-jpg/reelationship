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

async function readDiscovery(supabase: Supabase): Promise<DiscoveryState> {
  const { data, error } = await supabase.rpc("read_discovery");
  if (error || !data) return unavailable;
  const snapshot = data as DiscoverySnapshot;
  if (snapshot.status !== "active") return snapshot;

  const viewer = taste(snapshot.self);
  const ranked = snapshot.candidates.map((card) => ({ card, score: scoreTaste(viewer, taste(card), "weighted") }));
  ranked.sort((left, right) => (right.score.score ?? -1) - (left.score.score ?? -1)
    || left.card.id.localeCompare(right.card.id));
  const first = ranked[0];

  return {
    status: "active",
    self: snapshot.self,
    matches: snapshot.matches,
    candidate: first ? {
      ...first.card,
      alignment: alignmentLevel(first.score.score),
      shared: first.score.breakdown.flatMap(({ shared }) => shared).slice(0, 4),
    } : null,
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
  return { state: session.supabase ? await readDiscovery(session.supabase) : session.state };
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
  } else if (intent === "like" || intent === "pass" || intent === "block" || intent === "report") {
    const card = form.get("card");
    if (typeof card !== "string" || !cardId.test(card)) {
      message = "That profile is no longer available to you.";
    } else {
      const reason = form.get("reason");
      const { data, error } = await supabase.rpc("respond_to_discovery", {
        card,
        response: intent,
        report_reason: intent === "report" && typeof reason === "string" ? reason : null,
      });
      message = error ? "Could not save your response. Refresh and try again." : responseMessages[data];
    }
  }

  return { state: await readDiscovery(supabase), message };
}
