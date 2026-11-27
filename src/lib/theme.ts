export type Theme = "light" | "dark";
export type ThemeChoice = "system" | Theme;

// The theme script of the root layout reads the same key.
export const THEME_KEY = "theme";

// The colors of the browser bar. They are equal to the `themeColor` of the viewport in the root layout.
const THEME_COLORS: Record<Theme, string> = { light: "#f2f2f7", dark: "#000000" };

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function readChoice(stored: string | null): ThemeChoice {
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): Theme {
  if (choice !== "system") return choice;
  return prefersDark ? "dark" : "light";
}

// localStorage can throw, for example in private mode. Then the app follows the device.
export function readStoredChoice(): ThemeChoice {
  try {
    return readChoice(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

export function applyChoice(choice: ThemeChoice): void {
  const theme = resolveTheme(choice, matchMedia(DARK_QUERY).matches);
  document.documentElement.setAttribute("data-theme", theme);

  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    // With "system", each tag keeps the color of its own media query.
    const tagTheme = choice === "system" ? (meta.media === DARK_QUERY ? "dark" : "light") : theme;
    meta.content = THEME_COLORS[tagTheme];
  }

  // The theme of the page changes also when localStorage throws. Only the choice is not kept.
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {}
}
