'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ThemeProvider as MUIThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
    theme: ThemeMode;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<ThemeMode>('dark'); // Default to dark as requested previously
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') as ThemeMode;
        if (savedTheme) {
            setTheme(savedTheme);
        } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
            // Default to light if system prefers it and no saved preference
            // Actually, user said it's currently darkmode, so maybe they prefer starting dark.
            // Let's stick with dark as default for now or look at system.
        }
        setMounted(true);
    }, []);

    useEffect(() => {
        if (mounted) {
            const root = window.document.documentElement;
            root.classList.remove('light', 'dark');
            root.classList.add(theme);
            localStorage.setItem('theme', theme);
        }
    }, [theme, mounted]);

    const toggleTheme = () => {
        setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
    };

    const muiTheme = React.useMemo(() => createTheme({
        palette: {
            mode: theme,
            primary: {
                main: '#1867C0',
            },
            secondary: {
                main: '#FFC107',
            },
            background: {
                default: theme === 'light' ? '#ffffff' : '#0a0a0a',
                paper: theme === 'light' ? '#f5f5f5' : '#0f0f0f',
            },
        },
        typography: {
            fontFamily: '"Inter", "system-ui", "sans-serif"',
        },
    }), [theme]);


    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            <MUIThemeProvider theme={muiTheme}>
                <CssBaseline />
                {!mounted ? (
                    <div style={{ visibility: 'hidden' }}>{children}</div>
                ) : (
                    children
                )}
            </MUIThemeProvider>
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
