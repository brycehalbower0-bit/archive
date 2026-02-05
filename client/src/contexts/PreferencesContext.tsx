import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useFeaturePermissions } from "./FeaturePermissionsContext";
import { useTranslation as useI18nTranslation } from "@/lib/i18n";

export type ThemeMode = "light" | "dark" | "system";
export type UIScale = "small" | "medium" | "large";
export type Language = "en" | "de" | "es";
export type UIStyle = 
  | "default" 
  | "notebook" 
  | "magic-amber";

export interface CustomColors {
  primary: string;
  accent: string;
  background: string;
}

export interface NotebookPreferences {
  grain: boolean;
  lines: 'ruled' | 'dotted' | 'none';
  margin: boolean;
  stickyNotes: boolean;
}

interface Preferences {
  themeMode: ThemeMode;
  uiScale: UIScale;
  language: Language;
  uiStyle: UIStyle;
  customColors: CustomColors | null;
  transitionsEnabled: boolean;
  notebookPreferences: NotebookPreferences;
}

interface PreferencesContextType extends Preferences {
  setThemeMode: (mode: ThemeMode) => void;
  setUIScale: (scale: UIScale) => void;
  setLanguage: (language: Language) => void;
  setUIStyle: (style: UIStyle) => void;
  setCustomColors: (colors: CustomColors | null) => void;
  setTransitionsEnabled: (enabled: boolean) => void;
  setNotebookPreferences: (prefs: NotebookPreferences) => void;
  resetToDefaults: () => void;
  t: (key: import("@/lib/i18n").TranslationKey) => string;
}

const defaultNotebookPreferences: NotebookPreferences = {
  grain: true,
  lines: 'ruled',
  margin: true,
  stickyNotes: false,
};

const defaultPreferences: Preferences = {
  themeMode: "system",
  uiScale: "medium",
  language: "en",
  uiStyle: "default",
  customColors: null,
  transitionsEnabled: true,
  notebookPreferences: defaultNotebookPreferences,
};

const STORAGE_KEY = "inventory-preferences";

const PreferencesContext = createContext<PreferencesContextType | null>(null);

function getSystemTheme(): "light" | "dark" {
  if (typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  const effectiveTheme = mode === "system" ? getSystemTheme() : mode;
  
  if (effectiveTheme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

function applyUIScale(scale: UIScale) {
  const root = document.documentElement;
  const scaleValues = {
    small: "14px",
    medium: "16px",
    large: "18px",
  };
  root.style.fontSize = scaleValues[scale];
}

function isValidHSL(value: string): boolean {
  if (!value || !value.trim()) return false;
  const hslPattern = /^\d{1,3}\s+\d{1,3}%\s+\d{1,3}%$/;
  return hslPattern.test(value.trim());
}

function applyUIStyle(style: UIStyle, notebookPrefs?: NotebookPreferences) {
  const root = document.documentElement;
  
  // Remove all style classes first
  root.classList.remove("theme-notebook", "notebook-style", "magic-amber");
  
  // Remove font style properties
  root.style.removeProperty("--font-display");
  root.style.removeProperty("--font-body");
  root.style.removeProperty("--font-sans");
  
  // Remove notebook data attributes
  root.removeAttribute("data-nb-grain");
  root.removeAttribute("data-nb-lines");
  root.removeAttribute("data-nb-margin");
  
  // Clean up any glass-related CSS variables (just in case)
  const glassVarNames = [
    "--glass-blur", "--glass-opacity", "--glass-refraction-intensity",
    "--glass-caustics-opacity", "--glass-bloom-radius", "--glass-depth",
    "--glass-primary", "--glass-secondary", "--glass-accent",
    "--glass-muted", "--glass-highlight", "--lg-blur", "--lg-surface",
    "--lg-border", "--lg-shadow-0", "--lg-shadow-1", "--lg-shadow-2"
  ];
  glassVarNames.forEach(varName => {
    root.style.removeProperty(varName);
  });
  
  // Apply the selected style
  if (style === "magic-amber") {
    root.classList.add("magic-amber");
    
    if (import.meta.env.DEV) {
      console.info("[UISTYLE] Magic Amber theme applied");
    }
  } else if (style === "notebook") {
    root.classList.add("theme-notebook");
    
    // Apply notebook preferences as data attributes
    const prefs = notebookPrefs || defaultNotebookPreferences;
    root.setAttribute("data-nb-grain", prefs.grain ? "on" : "off");
    root.setAttribute("data-nb-lines", prefs.lines);
    root.setAttribute("data-nb-margin", prefs.margin ? "on" : "off");
    
    if (import.meta.env.DEV) {
      console.info("[UISTYLE] Notebook theme applied", prefs);
    }
  } else {
    // Default style - ensure clean state
    if (import.meta.env.DEV) {
      console.info("[UISTYLE] Default style applied");
    }
  }
  
  // Verification in dev mode
  if (import.meta.env.DEV && style !== "magic-amber") {
    const hasClass = root.classList.contains("magic-amber");
    if (hasClass) {
      console.warn("[MAGIC-AMBER] Cleanup: magic-amber class still present after switching away");
    }
  }
  if (import.meta.env.DEV && style !== "notebook") {
    const hasClass = root.classList.contains("theme-notebook");
    if (hasClass) {
      console.warn("[NOTEBOOK] Cleanup: theme-notebook class still present after switching away");
    }
  }
}

function applyCustomColors(colors: CustomColors | null) {
  const root = document.documentElement;
  
  if (colors) {
    if (isValidHSL(colors.primary)) {
      root.style.setProperty("--primary", colors.primary);
    } else {
      root.style.removeProperty("--primary");
    }
    if (isValidHSL(colors.accent)) {
      root.style.setProperty("--accent", colors.accent);
    } else {
      root.style.removeProperty("--accent");
    }
    if (isValidHSL(colors.background)) {
      root.style.setProperty("--background", colors.background);
    } else {
      root.style.removeProperty("--background");
    }
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--accent");
    root.style.removeProperty("--background");
  }
}

function applyLanguage(language: Language) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
}

function getBrowserLanguage(): Language {
  if (typeof window !== "undefined" && navigator.language) {
    const browserLang = navigator.language.toLowerCase();
    // Check for German (de, de-AT, de-CH, etc.)
    if (browserLang.startsWith("de")) {
      return "de";
    }
    // Check for Spanish (es, es-ES, es-MX, etc.)
    if (browserLang.startsWith("es")) {
      return "es";
    }
  }
  return "en";
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          // If language preference exists, use it; otherwise detect from browser
          // Merge notebook preferences with defaults
          return { 
            ...defaultPreferences, 
            ...parsed,
            language: parsed.language || getBrowserLanguage(),
            notebookPreferences: {
              ...defaultNotebookPreferences,
              ...(parsed.notebookPreferences || {})
            }
          };
        } catch {
          return { ...defaultPreferences, language: getBrowserLanguage() };
        }
      }
      // No stored preferences - detect from browser
      return { ...defaultPreferences, language: getBrowserLanguage() };
    }
    return defaultPreferences;
  });

  const { hasPermission } = useFeaturePermissions();

  useEffect(() => {
    applyTheme(preferences.themeMode);
    applyUIScale(preferences.uiScale);
    applyLanguage(preferences.language);
    
    // Apply UI style with notebook preferences, but enforce permissions
    const style = preferences.uiStyle;
    const canUseStyle =
      style === "default" ||
      (style === "magic-amber" && hasPermission("uiStyle:magic-amber")) ||
      (style === "notebook" && hasPermission("uiStyle:notebook"));

    const effectiveStyle = canUseStyle ? style : "default";
    if (effectiveStyle !== style) {
      // If user lost permission, reset style to default in state
      setPreferences((prev) => ({ ...prev, uiStyle: "default" }));
    }

    applyUIStyle(effectiveStyle, preferences.notebookPreferences);
    
    // Enforce custom color permissions
    const colors = hasPermission("feature:customColors") ? preferences.customColors : null;
    applyCustomColors(colors);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences, hasPermission]);

  const setTransitionsEnabled = (enabled: boolean) => {
    setPreferences((prev) => ({ ...prev, transitionsEnabled: enabled }));
  };

  useEffect(() => {
    if (preferences.themeMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => {
        applyTheme("system");
        // Re-apply UI style with notebook preferences
        applyUIStyle(preferences.uiStyle, preferences.notebookPreferences);
      };
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [preferences.themeMode, preferences.uiStyle, preferences.notebookPreferences]);

  const setThemeMode = (mode: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, themeMode: mode }));
  };

  const setUIScale = (scale: UIScale) => {
    setPreferences((prev) => ({ ...prev, uiScale: scale }));
  };

  const setLanguage = (language: Language) => {
    setPreferences((prev) => ({ ...prev, language }));
  };

  const setUIStyle = (style: UIStyle) => {
    // Enforce style permissions at write time
    if (
      style === "magic-amber" &&
      !hasPermission("uiStyle:magic-amber")
    ) {
      return;
    }
    if (
      style === "notebook" &&
      !hasPermission("uiStyle:notebook")
    ) {
      return;
    }
    setPreferences((prev) => ({ ...prev, uiStyle: style }));
  };

  const setCustomColors = (colors: CustomColors | null) => {
    if (!hasPermission("feature:customColors")) {
      return;
    }
    setPreferences((prev) => ({ ...prev, customColors: colors }));
  };

  const setNotebookPreferences = (prefs: NotebookPreferences) => {
    if (!hasPermission("feature:notebookPreferences")) {
      return;
    }
    setPreferences((prev) => ({ ...prev, notebookPreferences: prefs }));
  };

  const resetToDefaults = () => {
    setPreferences(defaultPreferences);
  };

  const t = useI18nTranslation(preferences.language);

  return (
    <PreferencesContext.Provider
      value={{
        ...preferences,
        setThemeMode,
        setUIScale,
        setLanguage,
        setUIStyle,
        setCustomColors,
        setTransitionsEnabled,
        setNotebookPreferences,
        resetToDefaults,
        t,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return context;
}
