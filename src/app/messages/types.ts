import type { Movie } from "../onboarding/types";

export type Conversation = {
  name: string;
  likedFilm: string | null;
  messages: { id: string; mine: boolean; body: string; sentAt: string }[];
  options: Movie[];
  myPick: number | null;
  partnerVoted: boolean;
  partnerPick: number | null;
};

export type ConversationState =
  | { status: "sign-in" | "closed" | "unavailable" }
  | { status: "open"; conversation: Conversation };

export const isConversationId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
