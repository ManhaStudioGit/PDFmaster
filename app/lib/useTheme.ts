import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./themeScript";

type Theme = "light" | "dark";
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

const read = (): Theme =>
  (document.documentElement.dataset.theme as Theme | undefined) ?? (deviceIsDark().matches ? "dark" : "light");

/** Follows the device until the person chooses. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, read, () => "light");
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private windows can refuse storage. The choice then lasts for this visit.
    }
  };
  return { theme, toggle };
}
