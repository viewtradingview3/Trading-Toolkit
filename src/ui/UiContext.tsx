import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type ThemeMode = "light" | "dark" | "system";

type UiContextType = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  resolvedTheme: "light" | "dark";
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
};

const UiContext = createContext<UiContextType | undefined>(undefined);

export function UiProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("trading-toolkit:theme");
    return saved === "dark" || saved === "system" ? saved : "light";
  });

  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    localStorage.getItem("trading-toolkit:sidebar-collapsed") === "true"
  );

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return;

    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, []);

  const resolvedTheme: "light" | "dark" =
    themeMode === "system" ? (systemDark ? "dark" : "light") : themeMode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  function setThemeMode(mode: ThemeMode) {
    setThemeModeState(mode);
    localStorage.setItem("trading-toolkit:theme", mode);
  }

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((current) => {
      const next = !current;
      localStorage.setItem("trading-toolkit:sidebar-collapsed", String(next));
      return next;
    });
  }

  const value = useMemo(
    () => ({
      themeMode,
      setThemeMode,
      resolvedTheme,
      sidebarCollapsed,
      toggleSidebarCollapsed,
    }),
    [themeMode, resolvedTheme, sidebarCollapsed]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const context = useContext(UiContext);
  if (!context) throw new Error("useUi must be used inside UiProvider.");
  return context;
}
