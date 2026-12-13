"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import styles from "./site.module.css";

const appLinks = [
  { href: "/onboarding", label: "Build a profile" },
  { href: "/discover", label: "Discovery" },
  { href: "/preview", label: "Sample profile" },
  { href: "/compatibility", label: "Compare tastes" },
];

function Brand() {
  return <Link href="/" className={styles.wordmark}>reelationship</Link>;
}

function SiteHeader({ pathname }: { pathname: string }) {
  const home = pathname === "/";
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeMenu() {
    menu.current?.removeAttribute("open");
  }

  const workspaceLinks = appLinks.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={closeMenu}>
      {label}
    </Link>
  ));

  return (
    <header className={styles.header}>
      <nav className={styles.headerInner} aria-label="Main navigation">
        <Brand />
        {home ? (
          <>
            <a className={styles.sectionLink} href="#how-it-works">How it works</a>
            <a className={`button button-primary ${styles.headerAction}`} href="#compatibility">Match example</a>
          </>
        ) : (
          <>
            <div className={styles.appNav}>{workspaceLinks}</div>
            <Link
              className={`button button-primary ${styles.headerAction}`}
              href="/account"
              aria-current={pathname === "/account" ? "page" : undefined}
              onClick={closeMenu}
            >
              Account
            </Link>
          </>
        )}
        <details
          className={styles.menu}
          ref={menu}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              closeMenu();
              summary.current?.focus();
            }
          }}
        >
          <summary ref={summary}>
            <span className="sr-only">Menu</span>
            <span className={styles.menuIcon} aria-hidden="true" />
          </summary>
          <div className={styles.menuLinks}>
            {home && (
              <>
                <a href="#how-it-works" onClick={closeMenu}>How it works</a>
                <a href="#compatibility" onClick={closeMenu}>Match example</a>
              </>
            )}
            {workspaceLinks}
            <Link href="/account" aria-current={pathname === "/account" ? "page" : undefined} onClick={closeMenu}>Account</Link>
          </div>
        </details>
      </nav>
    </header>
  );
}

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className={styles.site} id="top">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader key={pathname} pathname={pathname} />
      {children}
      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrand}>
            <Brand />
            <p>For people who lead with their favorite films.</p>
          </div>
          <nav className={styles.footerLinks} aria-label="Explore reelationship">
            <Link href="/preview">Sample profile</Link>
            <Link href="/onboarding">Build a profile</Link>
            <Link href="/account">Account</Link>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <p>Based on the Plotapp Framer template.</p>
          <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </footer>
    </div>
  );
}
