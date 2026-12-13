"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { deleteProfile } from "../onboarding/profile-actions";
import { AccountForm } from "./account-form";
import { accountStatus, signOut } from "./actions";
import { AppearanceSettings } from "./appearance-settings";
import styles from "./account.module.css";

const sections = [
  { id: "signin", label: "Sign-in", href: "/account" },
  { id: "profile", label: "Profile", href: "/account?tab=profile" },
  { id: "appearance", label: "Appearance", href: "/account?tab=appearance" },
  { id: "privacy", label: "Privacy", href: "/account?tab=privacy" },
] as const;

type AccountSection = Exclude<(typeof sections)[number]["id"], "appearance">;

function SignInSettings({ email }: { email: string }) {
  const [message, submit, pending] = useActionState(signOut, "");

  return (
    <section className={`${styles.panel} workspace-panel`} aria-labelledby="sign-in-heading">
      <h2 id="sign-in-heading">Sign-in</h2>
      <p>Signed in as <strong className={styles.email}>{email}</strong></p>
      <form action={submit}>
        <button className="button button-outline" disabled={pending}>Sign out</button>
      </form>
      {message && <p role="alert">{message}</p>}
    </section>
  );
}

function ProfileSettings({ signedIn }: { signedIn: boolean }) {
  return (
    <section className={`${styles.panel} workspace-panel`} aria-labelledby="profile-settings-heading">
      <h2 id="profile-settings-heading">Cinematic profile</h2>
      <p>Choose your top four films and set the movie preferences that appear on your profile.</p>
      <Link className={`button button-primary ${styles.action}`} href={signedIn ? "/onboarding?review=1" : "/onboarding"}>
        {signedIn ? "Edit cinematic profile" : "Build a profile"}
      </Link>
    </section>
  );
}

function PrivacySettings({ signedIn }: { signedIn: boolean }) {
  const [message, submit, pending] = useActionState(deleteProfile, "");

  return (
    <section className={`${styles.panel} workspace-panel`} aria-labelledby="privacy-settings-heading">
      <h2 id="privacy-settings-heading">Profile privacy</h2>
      <p>Your saved profile is private. If you join discovery, you choose to share your display name, top four films, and genres.</p>
      <Link className={`button button-outline ${styles.action}`} href="/discover">Manage discovery visibility</Link>
      {signedIn ? (
        <details className={styles.deletion}>
          <summary>Delete saved profile</summary>
          <p>This removes the profile saved to your account. You can clear browser drafts in your browser’s site data settings.</p>
          <form action={submit}>
            <button className="button button-outline" disabled={pending}>Confirm profile deletion</button>
          </form>
          {message && <p role="status">{message}</p>}
        </details>
      ) : (
        <Link className={`button button-outline ${styles.action}`} href="/account">Sign in to manage your profile</Link>
      )}
    </section>
  );
}

function AccountDetails({ section, confirmationFailed }: { section: AccountSection; confirmationFailed: boolean }) {
  const [account, setAccount] = useState<Awaited<ReturnType<typeof accountStatus>>>();
  const [loadError, setLoadError] = useState(false);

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
  if (section === "profile") return <ProfileSettings signedIn={Boolean(account.email)} />;
  if (!account.configured) return <p className="workspace-panel">Connect Supabase using the README setup steps to enable accounts.</p>;
  if (section === "privacy") return <PrivacySettings signedIn={Boolean(account.email)} />;

  return account.email ? <SignInSettings email={account.email} /> : <AccountForm confirmationFailed={confirmationFailed} />;
}

export function AccountSettings() {
  const query = useSearchParams();
  const section = sections.find(({ id }) => id === query.get("tab"))?.id ?? "signin";

  return (
    <>
      <nav className={styles.tabs} aria-label="Account settings">
        {sections.map(({ id, label, href }) => (
          <Link key={id} href={href} aria-current={section === id ? "page" : undefined} scroll={false}>
            {label}
          </Link>
        ))}
      </nav>
      {section === "appearance"
        ? <AppearanceSettings />
        : <AccountDetails section={section} confirmationFailed={query.get("confirmation") === "failed"} />}
    </>
  );
}
