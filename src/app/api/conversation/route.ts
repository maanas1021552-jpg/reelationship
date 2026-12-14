import { conversationSession, readConversation } from "../../messages/conversation-data";

export async function GET(request: Request) {
  const session = await conversationSession(new URL(request.url).searchParams.get("with"));
  const state = session.supabase ? await readConversation(session.supabase, session.card) : session.state;
  return Response.json(state, { headers: { "Cache-Control": "private, no-store" } });
}
