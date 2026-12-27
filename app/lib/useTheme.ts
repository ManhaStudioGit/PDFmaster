import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./themeScript";

type Theme = "light" | "dark";
export type ThemeChoice = Theme | "device";
const deviceIsDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(onChange: () => void) {
  const device = deviceIsDark();
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    device.removeEventListener("change", onChange);
  };
}

const readChoice = () => (document.documentElement.dataset.theme as Theme | undefined) ?? "device";
const read = (): Theme =>
  (document.documentElement.dataset.theme as Theme | undefined) ?? (deviceIsDark().matches ? "dark" : "light");

/** Follows the device until the person chooses. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, read, () => "light");
  const choice = useSyncExternalStore<ThemeChoice>(subscribe, readChoice, () => "device");
  const choose = (next: ThemeChoice) => {
    if (next === "device") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try {
      if (next === "device") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private windows can refuse storage. The choice then lasts for this visit.
    }
  };
  return { theme, choice, choose, toggle: () => choose(theme === "dark" ? "light" : "dark") };
}
