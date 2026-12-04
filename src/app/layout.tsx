import type { Metadata } from "next";
import { Brand, SiteHeader } from "./site-header";
import { ScrollProgress } from "./scroll-motion";
import "@fontsource-variable/bodoni-moda/wght.css";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "reelationship | Find Your Cinematic Soulmate",
    template: "%s | reelationship",
  },
  description: "Build your cinematic identity and discover people who share your taste in films, characters, and stories.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh flex flex-col antialiased">
        <a className="skip-link" href="#main">Skip to content</a>
        <ScrollProgress />
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="shell footer-inner">
            <Brand />
            <p>Dating for people who love movies.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
