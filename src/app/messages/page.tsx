import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchConversation } from "./match-conversation";
import styles from "./messages.module.css";

export const metadata: Metadata = { title: "Match conversation", robots: { index: false, follow: false } };

export default function MessagesPage() {
  return (
    <main id="main" className={`shell section workspace flex-1 ${styles.workspace}`} tabIndex={-1}>
      <Suspense fallback={<p className="workspace-status" role="status">Loading conversation…</p>}>
        <MatchConversation />
      </Suspense>
    </main>
  );
}
