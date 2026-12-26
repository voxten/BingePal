"use client";

import { useEffect, useState } from 'react';
import { readViewerLevel, VIEWER_LEVEL_EVENT } from '../services/viewerLevelService';

/** Level and tier of the signed-in user, cached by the profile page. Null until that page has run once. */
export default function useViewerLevel(uid) {
    const [level, setLevel] = useState(null);

    useEffect(() => {
        if (!uid) {
            setLevel(null);
            return;
        }
        const refresh = () => setLevel(readViewerLevel(uid));
        refresh();
        window.addEventListener(VIEWER_LEVEL_EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(VIEWER_LEVEL_EVENT, refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [uid]);

    return level;
}
