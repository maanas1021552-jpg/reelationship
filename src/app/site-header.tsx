import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand">
      reelationship<span aria-hidden="true">.</span>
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
          <Link href="/discover">Discovery demo</Link>
        </div>
        <Link href="/account" className="button button-outline">Account</Link>
      </nav>
    </header>
  );
}
