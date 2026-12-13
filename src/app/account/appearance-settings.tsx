import { useState, useSyncExternalStore } from "react";
import { defaultSiteTheme, siteThemes, siteThemeStorageKey, type SiteTheme } from "@/lib/site-theme";
import styles from "./account.module.css";

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function getTheme() {
  const value = document.documentElement.dataset.theme;
  return siteThemes.find(({ id }) => id === value)?.id ?? defaultSiteTheme;
}

export function AppearanceSettings() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => defaultSiteTheme);
  const [visitOnly, setVisitOnly] = useState(false);

  function chooseTheme(value: SiteTheme) {
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem(siteThemeStorageKey, value);
      setVisitOnly(false);
    } catch {
      setVisitOnly(true);
    }
  }

  return (
    <section className={`${styles.panel} workspace-panel`} aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">Appearance</h2>
      <p>Your theme applies across reelationship in this browser.</p>
      <fieldset className={styles.themes}>
        <legend>Website theme</legend>
        <div className={styles.themeOptions}>
          {siteThemes.map(({ id, label }) => (
            <label key={id} className={styles.themeOption}>
              <span className={styles.themePreview} data-theme-preview={id} aria-hidden="true">
                <span />
              </span>
              <span className={styles.themeLabel}>
                <input type="radio" name="site-theme" value={id} checked={theme === id} onChange={() => chooseTheme(id)} />
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {visitOnly && <p role="status">Theme applied for this visit. Browser storage is unavailable.</p>}
    </section>
  );
}
