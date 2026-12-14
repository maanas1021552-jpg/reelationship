"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { MoviePoster } from "../movie-poster";
import { updateConversation } from "./actions";
import styles from "./messages.module.css";
import { isConversationId, type Conversation, type ConversationState } from "./types";

type Controls = { submit: (form: FormData) => void; pending: boolean };
const messageTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function SharedPick({ conversation, submit, pending }: Controls & { conversation: Conversation }) {
  const { options, myPick, partnerPick, partnerVoted } = conversation;
  const agreed = myPick !== null && myPick === partnerPick;
  let result = "Pick one film. Both choices appear after you’ve each voted.";
  if (agreed) result = `You both picked ${options.find(({ id }) => id === myPick)?.title}.`;
  else if (myPick && partnerPick) result = `${conversation.name} picked ${options.find(({ id }) => id === partnerPick)?.title}. You can change your pick.`;
  else if (myPick) result = `Waiting for ${conversation.name} to pick.`;
  else if (partnerVoted) result = `${conversation.name} voted. Pick a film to see both choices.`;

  return (
    <section className={`workspace-panel ${styles.panel}`} aria-labelledby="shared-pick-heading">
      <h2 id="shared-pick-heading">Pick a movie together</h2>
      <p role="status" className={styles.pickStatus}>{result}</p>
      <form action={submit}>
        <input type="hidden" name="intent" value="vote" />
        <ol className={styles.filmOptions}>
          {options.map((movie) => (
            <li key={movie.id}>
              <button className={styles.filmOption} name="film" value={movie.id} aria-pressed={myPick === movie.id} disabled={pending}>
                <MoviePoster movie={movie} />
                <span>{movie.title}</span>
                {movie.year && <small>{movie.year}</small>}
              </button>
            </li>
          ))}
        </ol>
      </form>
    </section>
  );
}

function ConversationSafety({ submit, pending }: Controls) {
  return (
    <details className={styles.safety}>
      <summary>Manage this match</summary>
      <p>Unmatching removes this conversation from both accounts. Blocking also hides both profiles from each other.</p>
      <form className="onboarding-actions" action={submit}>
        <button className="button button-outline" name="intent" value="unmatch" disabled={pending}>Unmatch</button>
        <button className="button button-outline" name="intent" value="block" disabled={pending}>Block profile</button>
      </form>
      <form className={`movie-search ${styles.report}`} action={submit}>
        <label htmlFor="conversation-report">Report reason</label>
        <select id="conversation-report" name="reason" defaultValue="" required>
          <option value="" disabled>Select a reason</option>
          <option value="harassment">Harassment</option>
          <option value="inappropriate">Inappropriate profile or message</option>
          <option value="impersonation">Impersonation</option>
          <option value="other">Something else</option>
        </select>
        <button className="button button-outline" name="intent" value="report" disabled={pending}>Report and block</button>
      </form>
    </details>
  );
}

function MessageThread({ conversation, submit, pending, draft, onDraft }: Controls & {
  conversation: Conversation;
  draft: string;
  onDraft: (value: string) => void;
}) {
  const viewport = useRef<HTMLOListElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const firstRender = useRef(true);
  const { messages, likedFilm } = conversation;
  const last = messages.at(-1);

  useEffect(() => {
    const list = viewport.current;
    if (!list) return;
    if (firstRender.current || last?.mine || list.scrollHeight - list.clientHeight - list.scrollTop < 140) {
      list.scrollTop = list.scrollHeight;
    }
    firstRender.current = false;
  }, [last?.id, last?.mine]);

  function useOpener() {
    onDraft(likedFilm
      ? `What scene from ${likedFilm} would you show someone first?`
      : "What movie would you love to watch again for the first time?");
    textarea.current?.focus();
  }

  return (
    <section className={`workspace-panel ${styles.panel}`} aria-labelledby="conversation-thread">
      <h2 id="conversation-thread">Conversation</h2>
      {likedFilm && <p className={styles.filmCue}>{conversation.name} liked your pick <strong>{likedFilm}</strong>.</p>}
      {messages.length === 0 ? <p className={styles.empty}>Send your first message to {conversation.name}.</p> : (
        <ol ref={viewport} className={styles.transcript} role="log" aria-label="Messages" tabIndex={0}>
          {messages.map(({ id, mine, body, sentAt }) => (
            <li key={id} className={styles.message} data-mine={mine}>
              <span>{mine ? "You" : conversation.name} <time dateTime={sentAt}>{messageTime.format(new Date(sentAt))}</time></span>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      )}
      <form className="movie-search" action={submit}>
        <input type="hidden" name="intent" value="send" />
        <label htmlFor="match-message">Message</label>
        <textarea ref={textarea} id="match-message" name="message" rows={3} maxLength={1000} required
          value={draft} onChange={(event) => onDraft(event.target.value)} disabled={pending} />
        <div className="onboarding-actions">
          <button className="button button-primary" disabled={pending || !draft.trim()}>Send message</button>
          {messages.length === 0 && <button type="button" className="button button-outline" onClick={useOpener} disabled={pending || Boolean(draft)}>Use a film opener</button>}
        </div>
      </form>
    </section>
  );
}

function ConversationScreen({ card }: { card: string }) {
  const [state, setState] = useState<ConversationState>();
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();
  const request = useRef<AbortController | null>(null);
  const updating = useRef(false);
  const sendKey = useRef<{ body: string; id: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    async function refresh() {
      if (updating.current || request.current) return;
      const controller = new AbortController();
      request.current = controller;
      try {
        const response = await fetch(`/api/conversation?with=${card}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Could not load chat");
        const next: ConversationState = await response.json();
        if (mounted && !controller.signal.aborted) setState(next);
      } catch {
        if (mounted && !controller.signal.aborted) setState({ status: "unavailable" });
      } finally {
        if (request.current === controller) request.current = null;
      }
    }
    function refreshVisible() {
      if (document.visibilityState === "visible") void refresh();
    }

    void refresh();
    const interval = window.setInterval(refreshVisible, 4000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      mounted = false;
      request.current?.abort();
      request.current = null;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [card]);

  function submit(form: FormData) {
    if (updating.current) return;
    form.set("card", card);
    if (form.get("intent") === "send") {
      const body = draft.trim();
      if (sendKey.current?.body !== body) sendKey.current = { body, id: crypto.randomUUID() };
      form.set("request-id", sendKey.current.id);
    }
    updating.current = true;
    request.current?.abort();
    startTransition(async () => {
      try {
        const result = await updateConversation(form);
        setState(result.state);
        setNotice(result.notice);
        if (result.sent) {
          setDraft("");
          sendKey.current = null;
        }
      } catch {
        setNotice("Could not complete this action. Try again.");
      } finally {
        updating.current = false;
      }
    });
  }

  if (!state) return <p className="workspace-status" role="status">Loading conversation…</p>;

  if (state.status !== "open") {
    return (
      <>
        <h1>{state.status === "sign-in" ? "Sign in to chat" : "Conversation unavailable"}</h1>
        <p className="workspace-intro" role="status">{notice ?? (state.status === "closed" ? "This chat requires an active mutual match." : state.status === "unavailable" ? "Check back in a moment." : "Sign in to view your mutual matches.")}</p>
        <Link className="button button-outline workspace-cta" href={state.status === "sign-in" ? "/account" : "/discover"}>
          {state.status === "sign-in" ? "Go to account" : "Back to discovery"}
        </Link>
      </>
    );
  }

  return (
    <>
      <Link className={styles.backLink} href="/discover">Back to discovery</Link>
      <h1>{state.conversation.name}</h1>
      {notice && <p className="workspace-status" role="status">{notice}</p>}
      <div className={styles.layout}>
        <MessageThread conversation={state.conversation} draft={draft} onDraft={setDraft} submit={submit} pending={pending} />
        <SharedPick conversation={state.conversation} submit={submit} pending={pending} />
      </div>
      <ConversationSafety submit={submit} pending={pending} />
    </>
  );
}

export function MatchConversation() {
  const card = useSearchParams().get("with");
  if (!isConversationId(card)) {
    return <><h1>Messages</h1><Link className="button button-primary workspace-cta" href="/discover">Open your matches</Link></>;
  }
  return <ConversationScreen key={card} card={card} />;
}
