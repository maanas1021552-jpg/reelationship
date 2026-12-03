import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main id="main" className="shell section onboarding flex-1" tabIndex={-1}>
      <h1>Your <em>account.</em></h1>
      <Suspense fallback={<p role="status">Loading account…</p>}>
        <AccountForm />
      </Suspense>
    </main>
  );
}
