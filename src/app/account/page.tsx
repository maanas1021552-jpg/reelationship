import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main id="main" className="shell section workspace account-workspace flex-1" tabIndex={-1}>
      <h1>Your account.</h1>
      <Suspense fallback={<p className="workspace-status" role="status">Loading account…</p>}>
        <AccountForm />
      </Suspense>
    </main>
  );
}
