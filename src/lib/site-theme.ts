export const siteThemes = [
  { id: "original", label: "Original" },
  { id: "matinee", label: "Matinee" },
  { id: "midnight", label: "Midnight" },
] as const;

export type SiteTheme = (typeof siteThemes)[number]["id"];

export const defaultSiteTheme = siteThemes[0].id;
export const siteThemeStorageKey = "reelationship:site-theme";

// Run before the first paint so a saved palette is already in use on refresh.
export const siteThemeScript = `(() => {
  try {
    const storage = window.localStorage;
    const key = ${JSON.stringify(siteThemeStorageKey)};
    const themes = ${JSON.stringify(siteThemes.map(({ id }) => id))};
    const apply = (value) => {
      document.documentElement.dataset.theme = themes.includes(value)
        ? value
        : ${JSON.stringify(defaultSiteTheme)};
    };

    apply(storage.getItem(key));
    window.addEventListener("storage", (event) => {
      if (event.storageArea === storage && (event.key === key || event.key === null)) {
        apply(event.newValue);
      }
    });
  } catch {
    // Keep the CSS default when storage is unavailable.
  }
})();`;
