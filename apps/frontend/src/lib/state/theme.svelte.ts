export type ColorPreference = "light" | "dark" | "system";
export type ResolvedColorMode = "light" | "dark";
export type VisualTheme = "default" | "school" | "work";

const COLOR_MODE_KEY = "amertask_color_mode";
const VISUAL_THEME_KEY = "amertask_visual_theme";

class ThemeState {
  colorPreference = $state<ColorPreference>("light");
  systemDark = $state(false);
  visualTheme = $state<VisualTheme>("default");
  private initialized = false;

  get resolvedMode(): ResolvedColorMode {
    if (this.colorPreference === "system") {
      return this.systemDark ? "dark" : "light";
    }
    return this.colorPreference;
  }

  get isDark(): boolean {
    return this.resolvedMode === "dark";
  }

  init(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    this.systemDark = media.matches;
    media.addEventListener("change", (event) => {
      this.systemDark = event.matches;
      this.applyDom();
    });

    const storedMode = localStorage.getItem(COLOR_MODE_KEY);
    if (
      storedMode === "light" ||
      storedMode === "dark" ||
      storedMode === "system"
    ) {
      this.colorPreference = storedMode;
    } else {
      this.colorPreference = "system";
    }

    const storedVisual = localStorage.getItem(VISUAL_THEME_KEY);
    if (
      storedVisual === "default" ||
      storedVisual === "school" ||
      storedVisual === "work"
    ) {
      this.visualTheme = storedVisual;
    }

    this.applyDom();
  }

  setColorPreference(pref: ColorPreference): void {
    this.colorPreference = pref;
    if (typeof window !== "undefined") {
      localStorage.setItem(COLOR_MODE_KEY, pref);
    }
    this.applyDom();
  }

  toggleColorMode(): void {
    this.setColorPreference(this.isDark ? "light" : "dark");
  }

  setVisualTheme(theme: VisualTheme): void {
    this.visualTheme = theme;
    if (typeof window !== "undefined") {
      localStorage.setItem(VISUAL_THEME_KEY, theme);
    }
    this.applyDom();
  }

  private applyDom(): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("dark", this.isDark);
    root.setAttribute("data-visual-theme", this.visualTheme);
  }
}

export const themeState = new ThemeState();
