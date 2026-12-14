"use server";

import { conversationSession, readConversation } from "./conversation-data";
import { isConversationId, type ConversationState } from "./types";

type Result = { state: ConversationState; sent?: boolean; notice?: string };

export async function updateConversation(form: FormData): Promise<Result> {
  const session = await conversationSession(form.get("card"));
  if (!session.supabase) return { state: session.state };
  const { supabase, card } = session;
  const intent = form.get("intent");
  let notice: string | undefined;
  let sent = false;

  if (intent === "send") {
    const raw = form.get("message");
    const message = typeof raw === "string" ? raw.trim() : "";
    const requestId = form.get("request-id");
    if (!message || message.length > 1000 || !isConversationId(requestId)) {
      notice = "Enter a message of up to 1,000 characters.";
    } else {
      const { data, error } = await supabase.rpc("send_match_message", { card, message, request_id: requestId });
      sent = data === true && !error;
      if (!sent) notice = "Could not send your message. Try again.";
    }
  } else if (intent === "vote") {
    const value = form.get("film");
    const film = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0;
    if (!Number.isSafeInteger(film) || film < 1) {
      notice = "Choose a film from this conversation.";
    } else {
      const { data, error } = await supabase.rpc("vote_match_film", { card, film });
      if (data !== true || error) notice = "Could not save your pick. Try again.";
    }
  } else if (intent === "unmatch") {
    const { data, error } = await supabase.rpc("unmatch_discovery", { card });
    notice = data === true && !error ? "You unmatched." : "Could not unmatch. Try again.";
  } else if (intent === "block" || intent === "report") {
    const reason = form.get("reason");
    const { data, error } = await supabase.rpc("respond_to_discovery", {
      card, response: intent, report_reason: intent === "report" && typeof reason === "string" ? reason : null,
    });
    notice = !error && data === intent
      ? (intent === "report" ? "Report submitted and profile blocked." : "Profile blocked.")
      : "Could not complete this action. Try again.";
  }

  return { state: await readConversation(supabase, card), notice, sent };
}
