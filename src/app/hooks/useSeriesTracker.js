"use client";

import { useEffect, useMemo, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { getTVMazeEpisodes, recordWatchedEpisode } from '../services/recentWatchedService';
import { countEpisodes, needsEpisodeCheck, saveEpisodeCount } from '../services/seriesCatalogService';
import useEpisodeTracker from './useEpisodeTracker';

/**
 * Data side of the episode tracker: loads the TVMaze episode list, keeps the stored episode
 * count in sync and saves ticks to Firestore. Used by the side panel and by the window
 * (EpisodesModal). Mount it with key={series id}, so every series starts from its own state.
 *
 * Returns { tracker, loading, error, retry }; error: '' | 'no-id' | 'failed'.
 */
export default function useSeriesTracker(series, { isOwner = false } = {}) {
    const { user } = useAuth();
    const [episodes, setEpisodes] = useState(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    const userSeriesId = series.userSeriesId || series.id;

    useEffect(() => {
        setError('');
        setEpisodes(null);
        if (!series.tvmazeId) {
            setError('no-id');
            return;
        }

        let alive = true;
        getTVMazeEpisodes(series.tvmazeId).then((list) => {
            if (!alive) return;
            if (!list) {
                setError('failed');
                return;
            }
            setEpisodes(list);

            // New episodes/seasons may have aired since the last check: keep the stored counts in sync
            const fresh = countEpisodes(list, { ended: series.showStatus === 'Ended' });
            if (isOwner && (needsEpisodeCheck(series) || fresh.totalEpisodes !== series.totalEpisodes)) {
                saveEpisodeCount({
                    seriesId: series.seriesId,
                    userSeriesId,
                    current: { totalEpisodes: series.totalEpisodes, seasons: series.seasons },
                    fresh,
                });
            }
        });
        return () => { alive = false; };
        // Only a different show (or a retry) reloads the list, not every progress change
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [series.tvmazeId, attempt]);

    // Uses the live counted total, so a finished series reopens when a new season really starts.
    const resolveStatus = (watchedCount, total) => {
        if (total > 0 && watchedCount >= total) return 'completed';
        if (series.status === 'completed') return 'watching';
        return series.status;
    };

    const saveWatched = async (watchedList, { episode, seasonEpisodesCount, countedTotal }) => {
        const total = countedTotal ?? (series.totalEpisodes || 0);
        try {
            await updateDoc(doc(db, series.isLegacy ? 'series' : 'userSeries', userSeriesId), {
                watchedEpisodesList: watchedList,
                watchedEpisodes: watchedList.length,
                status: resolveStatus(watchedList.length, total)
            });

            // Log the episode just marked (for a whole season or "up to here": the last one) to the watch history
            if (episode) {
                recordWatchedEpisode({
                    userId: user?.uid || series.userId,
                    userSeriesId,
                    seriesId: series.seriesId || series.id,
                    seriesTitle: series.title,
                    imageUrl: episode.image?.original || episode.image?.medium || series.imageUrl,
                    episodeNumber: episode.trackerId,
                    seasonNumber: episode.season,
                    episodeInSeason: episode.number,
                    episodeTitle: episode.name,
                    runtime: episode.runtime || null,
                    airdate: episode.airdate || null,
                    seasonEpisodesCount,
                    tvmazeId: series.tvmazeId,
                    totalEpisodes: total || series.totalEpisodes,
                    watchedEpisodes: watchedList.length
                });
            }
        } catch (err) {
            console.error("Error updating watched episodes: ", err);
        }
    };

    // Older entries can have only a count, without the list: treat it as the first N episodes,
    // like the cards do, so the first tick here doesn't wipe that progress
    const savedWatched = useMemo(() => {
        const list = series.watchedEpisodesList || [];
        if (list.length > 0) return list;
        return Array.from({ length: Number(series.watchedEpisodes) || 0 }, (_, i) => i + 1);
    }, [series.watchedEpisodesList, series.watchedEpisodes]);

    const tracker = useEpisodeTracker({
        series,
        episodes,
        isOwner,
        initialWatched: savedWatched,
        initialSeason: series.initialSeason,
        onChange: saveWatched
    });

    return { tracker, loading: !episodes && !error, error, retry: () => setAttempt((n) => n + 1) };
}
