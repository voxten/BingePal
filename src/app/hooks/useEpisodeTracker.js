"use client";

import { useEffect, useMemo, useState } from 'react';
import {
    countEpisodes,
    groupBySeason,
    idsUpTo,
    indexEpisodes,
    lockReasonFor,
    nextUnwatchedEpisode,
    seasonAirYears,
    seasonProgress,
} from '../services/episodeRules';

/**
 * State and actions of the episode tracker, without Firebase (EpisodesModal saves, Storybook doesn't).
 *
 * episodes: raw TVMaze list, or null while loading.
 * onChange(watchedList, { episode, seasonEpisodesCount, countedTotal }) runs after every change;
 * `episode` is the one to log in Recently Watched (null when something was unticked).
 *
 * `initialWatched` is also followed later on: when the saved list changes elsewhere ("+" on a card,
 * another device), the ticks update to match it.
 *
 * Episodes that don't count yet can't be ticked, but an old tick can still be removed.
 */
export default function useEpisodeTracker({
    series,
    episodes,
    isOwner = false,
    initialWatched = [],
    initialSeason = null,
    onChange,
}) {
    const ended = series.showStatus === 'Ended';
    const { list, bySeason, seasons, countedTotal } = useMemo(() => {
        if (!Array.isArray(episodes)) return { list: [], bySeason: {}, seasons: [], countedTotal: null };
        const indexed = indexEpisodes(episodes);
        const grouped = groupBySeason(indexed);
        return {
            list: indexed,
            bySeason: grouped,
            seasons: Object.keys(grouped),
            countedTotal: countEpisodes(episodes, { ended }).totalEpisodes,
        };
    }, [episodes, ended]);

    const [watched, setWatched] = useState(() => new Set(initialWatched));
    // Compared by content, so a new array with the same episodes changes nothing
    const savedKey = [...initialWatched].sort((a, b) => a - b).join(',');
    useEffect(() => {
        setWatched(new Set(savedKey ? savedKey.split(',').map(Number) : []));
    }, [savedKey]);

    const [chosenSeason, setChosenSeason] = useState(initialSeason ? String(initialSeason) : null);
    const upNext = nextUnwatchedEpisode(list, watched, countedTotal);
    // The chosen (or requested) season once the list has it, else the one with the next episode,
    // else (all watched) the last one that counts
    const lastCounted = countedTotal ? list[countedTotal - 1] : null;
    const defaultSeason = String((upNext || lastCounted)?.season ?? '');
    const activeSeason = chosenSeason && bySeason[chosenSeason]
        ? chosenSeason
        : bySeason[defaultSeason] ? defaultSeason : seasons[0] ?? null;
    // Lowest counted episode that isn't ticked; "up to here" only helps after it
    const firstGap = list.find((ep) => (countedTotal == null || ep.trackerId <= countedTotal) && !watched.has(ep.trackerId))?.trackerId ?? null;

    const commit = (next, episode, { followNext = false } = {}) => {
        // Ticking inside a season keeps it open; "mark next" moves on to the next episode's season
        setChosenSeason(followNext ? null : activeSeason);
        setWatched(next);
        onChange?.([...next], {
            episode,
            seasonEpisodesCount: episode ? bySeason[String(episode.season)]?.length || null : null,
            countedTotal,
        });
    };

    const toggleEpisode = (id) => {
        const ep = list[id - 1];
        if (!isOwner || !ep) return;
        const next = new Set(watched);
        if (next.has(id)) {
            next.delete(id);
            commit(next, null);
        } else if (!lockReasonFor(ep, countedTotal)) {
            next.add(id);
            commit(next, ep);
        }
    };

    const toggleSeason = (key) => {
        if (!isOwner) return;
        const counted = (bySeason[key] || []).filter((ep) => countedTotal == null || ep.trackerId <= countedTotal);
        if (counted.length === 0) return;
        const next = new Set(watched);
        const allWatched = counted.every((ep) => next.has(ep.trackerId));
        counted.forEach((ep) => (allWatched ? next.delete(ep.trackerId) : next.add(ep.trackerId)));
        // Marking a whole season logs its last episode
        commit(next, allWatched ? null : counted[counted.length - 1]);
    };

    const markUpTo = (id) => {
        if (!isOwner || !list[id - 1]) return;
        const ids = idsUpTo(list, id, countedTotal).filter((x) => !watched.has(x));
        if (ids.length === 0) return;
        commit(new Set([...watched, ...ids]), list[id - 1]);
    };

    const markNext = () => {
        if (!isOwner || !upNext) return;
        commit(new Set([...watched, upNext.trackerId]), upNext, { followNext: true });
    };

    const episodeState = (ep) => {
        const isWatched = watched.has(ep.trackerId);
        const lock = lockReasonFor(ep, countedTotal);
        return {
            isWatched,
            lock,
            canToggle: isOwner && (!lock || isWatched),
            isUpNext: upNext?.trackerId === ep.trackerId,
            canMarkUpTo: isOwner && !lock && firstGap != null && firstGap < ep.trackerId,
        };
    };

    const season = (key) => {
        const seasonEps = bySeason[key] || [];
        return { key, episodes: seasonEps, years: seasonAirYears(seasonEps), ...seasonProgress(seasonEps, watched, countedTotal) };
    };

    // While loading, the header falls back to the stored count
    const total = countedTotal ?? (Number(series.totalEpisodes) || 0);
    const watchedCount = watched.size;
    const percent = total > 0 ? Math.min(Math.round((watchedCount / total) * 100), 100) : 0;

    return {
        series,
        isOwner,
        list,
        seasons,
        activeSeason,
        setActiveSeason: setChosenSeason,
        countedTotal,
        total,
        watchedCount,
        percent,
        upNext,
        episodeState,
        season,
        current: season(activeSeason),
        toggleEpisode,
        toggleSeason,
        markUpTo,
        markNext,
    };
}
