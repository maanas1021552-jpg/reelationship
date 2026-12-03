import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand">
      <span className="brand-mark" aria-hidden="true">♥</span>
      reelationship<span className="brand-period" aria-hidden="true">.</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <nav className="shell nav" aria-label="Main navigation">
        <Brand />
        <div className="nav-links">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#compatibility">Compatibility</Link>
          <Link href="/account">Account</Link>
        </div>
        <Link href="/preview" className="button button-outline">Explore preview</Link>
      </nav>
    </header>
  );
}
