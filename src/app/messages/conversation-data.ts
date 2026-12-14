import { createSupabase } from "@/lib/supabase";
import { isConversationId, type Conversation, type ConversationState } from "./types";

type Supabase = NonNullable<Awaited<ReturnType<typeof createSupabase>>>;

export async function conversationSession(card: unknown) {
  if (!isConversationId(card)) return { state: { status: "closed" } satisfies ConversationState } as const;
  const supabase = await createSupabase();
  if (!supabase) return { state: { status: "unavailable" } satisfies ConversationState } as const;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { state: { status: "sign-in" } satisfies ConversationState } as const;
  return { supabase, card } as const;
}

export async function readConversation(supabase: Supabase, card: string): Promise<ConversationState> {
  const { data, error } = await supabase.rpc("read_match_conversation", { card });
  if (error) return { status: "unavailable" };
  if (!data) return { status: "closed" };
  return { status: "open", conversation: data as Conversation };
}
