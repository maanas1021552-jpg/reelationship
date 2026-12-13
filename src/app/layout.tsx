import type { Metadata } from "next";
import { siteThemeScript } from "@/lib/site-theme";
import { SiteChrome } from "./site-header";
import "@fontsource-variable/google-sans";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "reelationship | Four films. One first date.",
    template: "%s | reelationship",
  },
  description: "Build a reelationship profile from your favorite films, genres, directors, and movie opinions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: siteThemeScript }} />
      </head>
      <body className="min-h-dvh flex flex-col antialiased">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
