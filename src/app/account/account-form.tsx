"use client";

import { useActionState, useState } from "react";
import { authenticate } from "./actions";
import styles from "./account.module.css";

export function AccountForm({ confirmationFailed }: { confirmationFailed: boolean }) {
  const [registering, setRegistering] = useState(false);
  const [message, submit, pending] = useActionState(authenticate, "");

  return (
    <section className={`${styles.panel} workspace-panel`} aria-labelledby="account-action">
      <h2 id="account-action">{registering ? "Create an account" : "Sign in"}</h2>
      {confirmationFailed && <p role="alert">That confirmation link was invalid or expired.</p>}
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
