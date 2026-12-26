"use client";

import { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

const sameSeries = (s, item) =>
    s.id === item.userSeriesId || s.seriesId === item.seriesId || s.id === item.seriesId;

/**
 * The user's recently watched series, newest first, one entry per series: { key, series, watchedAt }.
 * Reads userHistory/{uid}; accounts from before it existed fall back to lastWatchedAt on the series.
 * Entries of series that are no longer in the collection are left out.
 */
export default function useWatchHistory(userId, allSeries) {
    const [items, setItems] = useState(null);

    useEffect(() => {
        setItems(null);
        if (!userId) return;
        return onSnapshot(
            doc(db, 'userHistory', userId),
            (snap) => setItems(Array.isArray(snap.data()?.items) ? snap.data().items : []),
            (err) => {
                console.error('Error reading watch history:', err);
                setItems([]);
            }
        );
    }, [userId]);

    const recent = useMemo(() => {
        if (!items) return [];
        const entries = items.length > 0
            ? items.map((item) => ({ key: item.seriesId, series: allSeries.find((s) => sameSeries(s, item)), watchedAt: item.watchedAt || 0 }))
            : allSeries
                .filter((s) => s.lastWatchedAt > 0)
                .map((s) => ({ key: null, series: s, watchedAt: s.lastWatchedAt }));

        const seen = new Set();
        return entries
            .filter(({ series }) => {
                if (!series || seen.has(series.id)) return false;
                seen.add(series.id);
                return true;
            })
            .sort((a, b) => b.watchedAt - a.watchedAt);
    }, [items, allSeries]);

    return { recent, loaded: items !== null };
}
