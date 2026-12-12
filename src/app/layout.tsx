import type { Metadata } from "next";
import { SiteChrome } from "./site-header";
import "@fontsource-variable/google-sans";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "reelationship | Four films. One first date.",
    template: "%s | reelationship",
  },
  description: "Build your cinematic identity and discover people who share your taste in films, characters, and stories.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh flex flex-col antialiased">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
