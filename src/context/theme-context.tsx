"use client";

import {
    createContext,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

export type Theme = "light" | "dark" | "system";

interface ThemeContextValue {
    setTheme: (theme: Theme) => void;
    theme: Theme;
}

const STORAGE_KEY = "graveboards-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

const isTheme = (value: string | null): value is Theme => (
    value === "light" || value === "dark" || value === "system"
);

const applyTheme = (theme: Theme, systemDark: boolean) => {
    const dark = theme === "dark" || (theme === "system" && systemDark);

    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
};

export const ThemeProvider = ({children}: {children: ReactNode}) => {
    const [mounted, setMounted] = useState(false);
    const [theme, setThemeState] = useState<Theme>("system");

    useEffect(() => {
        let storedTheme: string | null = null;
        try {
            storedTheme = localStorage.getItem(STORAGE_KEY);
        } catch {}

        setThemeState(isTheme(storedTheme) ? storedTheme : "system");
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) {
            return;
        }

        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const updateTheme = () => applyTheme(theme, media.matches);

        updateTheme();

        if (theme === "system") {
            media.addEventListener("change", updateTheme);
            return () => media.removeEventListener("change", updateTheme);
        }
    }, [mounted, theme]);

    const setTheme = useCallback((nextTheme: Theme) => {
        try {
            localStorage.setItem(STORAGE_KEY, nextTheme);
        } catch {}
        setThemeState(nextTheme);
    }, []);
    const value = useMemo(() => ({setTheme, theme}), [setTheme, theme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error("useTheme must be used within ThemeProvider");
    }

    return context;
};
