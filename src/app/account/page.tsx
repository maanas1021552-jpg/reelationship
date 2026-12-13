import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountSettings } from "./account-settings";
import styles from "./account.module.css";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main id="main" className={`shell section workspace flex-1 ${styles.workspace}`} tabIndex={-1}>
      <h1>Your account.</h1>
      <Suspense fallback={<p className="workspace-status" role="status">Loading account…</p>}>
        <AccountSettings />
      </Suspense>
    </main>
  );
}
