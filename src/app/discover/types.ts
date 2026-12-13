import type { alignmentLevel } from "@/lib/compatibility/alignment-level";
import type { Choice, Movie } from "../onboarding/types";

export type DiscoveryCard = { id: string; name: string; movies: Movie[]; genres: Choice[] };

export type DiscoveryCandidate = DiscoveryCard & {
  alignment: ReturnType<typeof alignmentLevel>;
  shared: string[];
  exposure?: string;
};

export type DiscoveryState =
  | { status: "sign-in" | "invite" | "ineligible" | "profile" | "unavailable" }
  | { status: "ready"; name: string }
  | { status: "active"; self: DiscoveryCard; candidate: DiscoveryCandidate | null; matches: DiscoveryCard[] };

export type DiscoveryResult = { state: DiscoveryState; message?: string; measurement?: boolean };
