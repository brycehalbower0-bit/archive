import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslation as useI18nTranslation } from "@/lib/i18n";
import { getThemeEngine as createThemeEngine } from "@/lib/theme-engine/ThemeEngine";
import type { LiquidGlassThemeEngine, Season } from "@/lib/theme-engine/ThemeEngine";
import { toast } from "@/hooks/use-toast";

export type ThemeMode = "light" | "dark" | "system";
export type UIScale = "small" | "medium" | "large";
export type Language = "en" | "de" | "es";
export type UIStyle = 
  | "default" 
  | "notebook" 
  | "liquidglass"
  | "amber-drift"
  | "frosted-silence"
  | "petal-bloom"
  | "solar-wave";

export interface CustomColors {
  primary: string;
  accent: string;
  background: string;
}

interface Preferences {
  themeMode: ThemeMode;
  uiScale: UIScale;
  language: Language;
  uiStyle: UIStyle;
  customColors: CustomColors | null;
  transitionsEnabled: boolean;
  showThemeInspector: boolean;
}

interface PreferencesContextType extends Preferences {
  setThemeMode: (mode: ThemeMode) => void;
  setUIScale: (scale: UIScale) => void;
  setLanguage: (language: Language) => void;
  setUIStyle: (style: UIStyle) => void;
  setCustomColors: (colors: CustomColors | null) => void;
  setTransitionsEnabled: (enabled: boolean) => void;
  setShowThemeInspector: (enabled: boolean) => void;
  resetToDefaults: () => void;
  t: (key: import("@/lib/i18n").TranslationKey) => string;
}

const defaultPreferences: Preferences = {
  themeMode: "system",
  uiScale: "medium",
  language: "en",
  uiStyle: "default",
  customColors: null,
  transitionsEnabled: true,
  showThemeInspector: false,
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

// Import glass style factory at module level
let createGlassStyleManager: ((style: UIStyle) => import("@/lib/ui-styles/glass/GlassStyleManager").GlassStyleManager | null) | null = null;

// Track current style manager for cleanup
let currentStyleManager: import("@/lib/ui-styles/glass/GlassStyleManager").GlassStyleManager | null = null;

// Import ThemeEngine for seasonal glass themes
let themeEngine: LiquidGlassThemeEngine | null = null;

// Lazy load factory to avoid circular dependencies
function getGlassStyleManager(style: UIStyle) {
  if (!createGlassStyleManager) {
    try {
      const factory = require("@/lib/ui-styles/factory");
      createGlassStyleManager = factory.createGlassStyleManager;
    } catch (error) {
      console.warn("Failed to load glass style factory:", error);
      return null;
    }
  }
  return createGlassStyleManager ? createGlassStyleManager(style) : null;
}

// Get or create ThemeEngine instance
function getThemeEngine(): LiquidGlassThemeEngine | null {
  if (!themeEngine) {
    try {
      themeEngine = createThemeEngine();
      
      if (import.meta.env.DEV) {
        console.info("[THEME] ThemeEngine created successfully");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : '';
      
      console.error("[PreferencesContext] Failed to create ThemeEngine:", error);
      console.error("[PreferencesContext] Error stack:", errorStack);
      
      // Show visible error in dev mode
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        toast({
          title: "ThemeEngine Failed to Load",
          description: `ThemeEngine failed to load (see console for details). Error: ${errorMessage}`,
          variant: "destructive",
          duration: 10000, // Show for 10 seconds
        });
      }
      
      return null;
    }
  }
  // Always ensure engine is initialized before use
  if (themeEngine && !themeEngine.getIsInitialized()) {
    themeEngine.init();
  }
  return themeEngine;
}

// Map UIStyle to Season for seasonal variants
function uiStyleToSeason(style: UIStyle): Season | null {
  switch (style) {
    case "amber-drift":
      return "fall";
    case "frosted-silence":
      return "winter";
    case "petal-bloom":
      return "spring";
    case "solar-wave":
      return "summer";
    default:
      return null;
  }
}

function applyUIStyle(style: UIStyle, isDarkParam: boolean = false) {
  if (import.meta.env.DEV) {
    console.info("[UISTYLE] applying", { style, isDark: isDarkParam });
  }
  
  const root = document.documentElement;
  const isDark = isDarkParam || root.classList.contains("dark");
  
  // Clean up previous glass style manager if switching away from glass styles
  const isGlassStyle = style === "liquidglass" || style === "amber-drift" || 
                       style === "frosted-silence" || style === "petal-bloom" || 
                       style === "solar-wave";
  
  // Check if this is a seasonal variant that should use ThemeEngine
  const season = uiStyleToSeason(style);
  const isSeasonalTheme = season !== null;
  
  if (import.meta.env.DEV) {
    console.info("[UISTYLE] resolved season", { style, season, isSeasonalTheme });
  }
  
  // Clean up old style manager if switching away from glass styles
  if (!isGlassStyle && currentStyleManager) {
    currentStyleManager.removeStyle(root);
    currentStyleManager = null;
  }
  
  // Destroy ThemeEngine if switching away from seasonal themes
  if (!isSeasonalTheme && themeEngine) {
    themeEngine.destroy();
    themeEngine = null;
  }
  
  // Handle seasonal glass themes using ThemeEngine (new system)
  if (isSeasonalTheme && season) {
    // Remove notebook style if active
    root.classList.remove("notebook-style");
    root.style.removeProperty("--font-display");
    root.style.removeProperty("--font-body");
    root.style.removeProperty("--font-sans");
    
    // Clean up old manager if exists
    if (currentStyleManager) {
      currentStyleManager.removeStyle(root);
      currentStyleManager = null;
    }
    
    // Use ThemeEngine for seasonal themes
    try {
      const engine = getThemeEngine();
      
      if (import.meta.env.DEV) {
        console.info("[UISTYLE] ThemeEngine instance", { engine: engine ? "exists" : "null", season });
      }
      
      if (!engine) {
        throw new Error("ThemeEngine instance is null");
      }
      
      // Ensure engine is initialized before setting season
      if (!engine.getIsInitialized()) {
        if (import.meta.env.DEV) {
          console.info("[UISTYLE] Initializing ThemeEngine");
        }
        engine.init();
      }
      
      engine.setSeason(season);
      engine.setMode("magic"); // Default to magic mode for now
      
      if (import.meta.env.DEV) {
        console.info("[UISTYLE] ThemeEngine applied", { season, mode: "magic" });
      }
      
      return;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : '';
      
      console.error('[PreferencesContext] Failed to apply seasonal theme:', error);
      console.error('[PreferencesContext] Error stack:', errorStack);
      
      // Show visible error in dev mode
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        toast({
          title: "Theme Application Failed",
          description: `Failed to apply seasonal theme "${style}" (see console for details). Error: ${errorMessage}`,
          variant: "destructive",
          duration: 10000,
        });
      }
      
      // Don't return - fall through to default handling
    }
  }
  
  // Handle non-seasonal glass styles using old GlassStyleManager (backward compatibility)
  if (isGlassStyle && !isSeasonalTheme) {
    // Remove notebook style if active
    root.classList.remove("notebook-style");
    root.style.removeProperty("--font-display");
    root.style.removeProperty("--font-body");
    root.style.removeProperty("--font-sans");
    
    // Clean up ThemeEngine if exists
    if (themeEngine) {
      themeEngine.destroy();
      themeEngine = null;
    }
    
    // Clean up previous manager if switching between glass styles
    if (currentStyleManager) {
      currentStyleManager.removeStyle(root);
    }
    
    // Apply glass style using old manager (for "liquidglass" style)
    const manager = getGlassStyleManager(style);
    if (manager) {
      currentStyleManager = manager;
      manager.applyStyle(root, isDark);
      return;
    }
  }
  
  // Handle notebook style
  if (style === "notebook") {
    // Remove glass styles
    const glassClasses = [
      "liquidglass-style",
      "amber-drift",
      "frosted-silence",
      "petal-bloom",
      "solar-wave"
    ];
    glassClasses.forEach(className => {
      root.classList.remove(className);
    });
    
    // Remove glass CSS variables
    const glassVarNames = [
      "--glass-blur", "--glass-opacity", "--glass-refraction-intensity",
      "--glass-caustics-opacity", "--glass-bloom-radius", "--glass-depth",
      "--glass-primary", "--glass-secondary", "--glass-accent",
      "--glass-muted", "--glass-highlight"
    ];
    glassVarNames.forEach(varName => {
      root.style.removeProperty(varName);
    });
    
    root.classList.add("notebook-style");
    root.style.setProperty("--font-display", "'Kalam', 'Architects Daughter', cursive");
    root.style.setProperty("--font-body", "'Kalam', 'Architects Daughter', cursive");
    root.style.setProperty("--font-sans", "'Kalam', 'Architects Daughter', cursive");
  } else {
    // Default style - remove all special styles
    root.classList.remove("notebook-style");
    root.style.removeProperty("--font-display");
    root.style.removeProperty("--font-body");
    root.style.removeProperty("--font-sans");
    
    // Remove glass styles
    const glassClasses = [
      "liquidglass-style",
      "amber-drift",
      "frosted-silence",
      "petal-bloom",
      "solar-wave"
    ];
    glassClasses.forEach(className => {
      root.classList.remove(className);
    });
    
    // Remove glass CSS variables
    const glassVarNames = [
      "--glass-blur", "--glass-opacity", "--glass-refraction-intensity",
      "--glass-caustics-opacity", "--glass-bloom-radius", "--glass-depth",
      "--glass-primary", "--glass-secondary", "--glass-accent",
      "--glass-muted", "--glass-highlight"
    ];
    glassVarNames.forEach(varName => {
      root.style.removeProperty(varName);
    });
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
          return { 
            ...defaultPreferences, 
            ...parsed,
            language: parsed.language || getBrowserLanguage()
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

  useEffect(() => {
    applyTheme(preferences.themeMode);
    applyUIScale(preferences.uiScale);
    applyLanguage(preferences.language);
    
    // Apply UI style with dark mode awareness
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    applyUIStyle(preferences.uiStyle, isDark);
    
    applyCustomColors(preferences.customColors);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const setTransitionsEnabled = (enabled: boolean) => {
    setPreferences((prev) => ({ ...prev, transitionsEnabled: enabled }));
  };

  useEffect(() => {
    if (preferences.themeMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => {
        applyTheme("system");
        // Re-apply UI style with updated dark mode state
        const root = document.documentElement;
        const isDark = root.classList.contains("dark");
        applyUIStyle(preferences.uiStyle, isDark);
      };
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [preferences.themeMode, preferences.uiStyle]);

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
    setPreferences((prev) => ({ ...prev, uiStyle: style }));
  };

  const setCustomColors = (colors: CustomColors | null) => {
    setPreferences((prev) => ({ ...prev, customColors: colors }));
  };

  const setShowThemeInspector = (enabled: boolean) => {
    setPreferences((prev) => ({ ...prev, showThemeInspector: enabled }));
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
        setShowThemeInspector,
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
