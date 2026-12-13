"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { accountStatus, authenticate, signOut } from "./actions";
import { deleteProfile } from "../onboarding/profile-actions";

export function AccountForm() {
  const query = useSearchParams();
  const [account, setAccount] = useState<Awaited<ReturnType<typeof accountStatus>>>();
  const [loadError, setLoadError] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [message, submit, pending] = useActionState(authenticate, "");
  const [signOutMessage, submitSignOut, signingOut] = useActionState(signOut, "");
  const [deleteMessage, submitDelete, deleting] = useActionState(deleteProfile, "");

  useEffect(() => {
    let active = true;
    accountStatus().then(
      (result) => { if (active) setAccount(result); },
      () => { if (active) setLoadError(true); },
    );
    return () => { active = false; };
  }, []);

  if (loadError) return <p className="workspace-status" role="alert">Could not load your account. Refresh to try again.</p>;
  if (!account) return <p className="workspace-status" role="status">Loading account…</p>;
  if (!account.configured) return <p className="workspace-panel">Connect Supabase using the README setup steps to enable accounts.</p>;
  if (account.email) {
    return (
      <section className="workspace-panel" aria-label="Signed-in account">
        <p>Signed in as {account.email}</p>
        <div className="onboarding-actions">
          <Link className="button button-primary" href="/onboarding?review=1">Edit cinematic profile</Link>
          <form action={submitSignOut}>
            <button className="button button-outline" disabled={signingOut}>Sign out</button>
          </form>
        </div>
        {signOutMessage && <p role="alert">{signOutMessage}</p>}
        <details>
          <summary>Delete saved profile</summary>
          <p className="account-delete-copy">This removes the profile saved to your account. Browser drafts can be cleared from your browser’s site data settings.</p>
          <form action={submitDelete} className="onboarding-actions">
            <button className="button button-outline" disabled={deleting}>Confirm profile deletion</button>
          </form>
          {deleteMessage && <p role="status">{deleteMessage}</p>}
        </details>
      </section>
    );
  }

  return (
    <section className="workspace-panel" aria-labelledby="account-action">
      <h2 id="account-action">{registering ? "Create an account" : "Sign in"}</h2>
      {query.get("confirmation") === "failed" && <p role="alert">That confirmation link was invalid or expired.</p>}
      <form action={submit} className="movie-search">
        <input type="hidden" name="intent" value={registering ? "register" : "signin"} />
        <label htmlFor="account-email">Email</label>
        <input id="account-email" type="email" name="email" autoComplete="email" maxLength={254} required />
        <label htmlFor="account-password">Password</label>
        <input id="account-password" type="password" name="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined} maxLength={72} required />
        {registering && <label className="account-consent"><input type="checkbox" name="adult" required /> I am at least 18 years old.</label>}
        <div className="onboarding-actions">
          <button className="button button-primary" disabled={pending}>{registering ? "Create account" : "Sign in"}</button>
          <button type="button" className="button button-outline" disabled={pending} onClick={() => setRegistering(!registering)}>
            {registering ? "Already have an account?" : "Create an account"}
          </button>
        </div>
        {message && <p role="status">{message}</p>}
      </form>
    </section>
  );
}
