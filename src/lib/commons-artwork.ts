import type { MovieArtwork } from "../app/onboarding/types";

export const wikimediaAgent = "reelationship/1.0 (https://github.com/maanas1021552-jpg/reelationship)";

type CommonsImage = {
  thumburl?: string;
  descriptionurl?: string;
  extmetadata?: Record<string, { value?: string }>;
};

function asArtwork(image: CommonsImage | undefined): Omit<MovieArtwork, "kind"> | null {
  const src = image?.thumburl;
  const source = image?.descriptionurl;
  if (!src || !/^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//.test(src) ||
      !source?.startsWith("https://commons.wikimedia.org/wiki/File:")) return null;

  const metadata = image?.extmetadata;
  const restrictions = metadata?.Restrictions?.value?.trim();
  if (restrictions && restrictions !== "trademarked") return null;
  const license = metadata?.LicenseShortName?.value;
  const artist = metadata?.Artist?.value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (license === "Public domain" || license === "CC0") return { src, source, credit: artist ? `${artist} · ${license}` : license };
  if (!artist || !license || !/^CC BY(?:-SA)? [1-4]\.0(?: [\w -]+)?$/.test(license)) return null;
  return { src, source, credit: `${artist} · ${license}` };
}

export function commonsFileKey(name: string) {
  return name.replaceAll("_", " ").normalize("NFC");
}

export async function commonsArtworks(filenames: string[]) {
  const artworks = new Map<string, Omit<MovieArtwork, "kind">>();
  if (!filenames.length) return artworks;

  const query = new URLSearchParams({
    action: "query", format: "json", formatversion: "2",
    titles: filenames.map((name) => `File:${name}`).join("|"),
    prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "330",
    iiextmetadatafilter: "LicenseShortName|Artist|Restrictions",
  });
  try {
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, {
      headers: { "User-Agent": wikimediaAgent, Accept: "application/json" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return artworks;
    const data: { query?: { pages?: { title: string; imageinfo?: CommonsImage[] }[] } } = await response.json();
    for (const page of data.query?.pages ?? []) {
      const artwork = asArtwork(page.imageinfo?.[0]);
      if (artwork) artworks.set(commonsFileKey(page.title.slice("File:".length)), artwork);
    }
  } catch {
    // Film lookup still works while poster metadata is unavailable.
  }
  return artworks;
}
