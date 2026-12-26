"use client";

import { useEffect, useState } from 'react';

const THEME_EVENT = 'bingepal:theme';

/**
 * Light/dark theme. The inline script in layout.js applies the saved theme before the first
 * paint; this hook picks up its result and saves the choice when the user switches.
 */
export default function useTheme() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        const sync = () => setDark(document.documentElement.classList.contains('dark'));
        sync();
        // The sidebar and the phone bar each have a switch; keep them in step
        window.addEventListener(THEME_EVENT, sync);
        return () => window.removeEventListener(THEME_EVENT, sync);
    }, []);

    const toggle = () => {
        const next = !document.documentElement.classList.contains('dark');
        document.documentElement.classList.toggle('dark', next);
        window.dispatchEvent(new Event(THEME_EVENT));
        try {
            localStorage.setItem('theme', next ? 'dark' : 'light');
        } catch { /* storage blocked: the choice lasts until reload */ }
    };

    return { dark, toggle };
}
