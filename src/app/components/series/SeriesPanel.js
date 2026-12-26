"use client";

import { useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiCheck, FiGrid, FiList, FiLoader, FiMaximize2, FiRotateCw, FiX } from 'react-icons/fi';
import Poster from '../ui/Poster';
import Button, { IconButton } from '../ui/Button';
import ProgressBar from '../ui/ProgressBar';
import RatingStars from '../ui/RatingStars';
import SegmentedControl from '../ui/SegmentedControl';
import StreamingBadge from '../ui/StreamingBadge';
import { Select } from '../ui/Field';
import { STATUS_OPTIONS } from '../ui/StatusBadge';
import EpisodeTable from '../tracker/EpisodeTable';
import EpisodeTiles from '../tracker/EpisodeTiles';
import EpisodeTracker from '../tracker/EpisodeTracker';
import { SeasonHeader, SeasonTabs } from '../tracker/TrackerParts';
import { TRACKER_ERRORS } from '../EpisodesModal';
import SeriesCardMenu from './SeriesCardMenu';
import useSeriesTracker from '../../hooks/useSeriesTracker';
import { formatEpisodeCode, nextEpisodeFor } from '../../services/episodeRules';

const VIEW_STORAGE_KEY = 'bingepal:panel-view';
const VIEW_OPTIONS = [
    { value: 'list', icon: FiList, title: 'List' },
    { value: 'tiles', icon: FiGrid, title: 'Tiles' },
];

/** Drawer and phone sheet: takes the focus, page behind doesn't scroll, Esc closes. */
function useOverlay(active, panelRef, onClose) {
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!active) return;
        // Menus and windows opened from the panel handle Esc themselves
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            const others = [...document.querySelectorAll('[role="dialog"]')].filter((el) => el !== panelRef.current);
            if (others.length === 0) onCloseRef.current();
        };
        panelRef.current?.focus({ preventScroll: true });
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            document.removeEventListener('keydown', onKey);
        };
    }, [active, panelRef]);
}

/**
 * The selected series next to the collection: status, rating, progress and every episode.
 * docked: a column on the right (wide screens). Otherwise it slides over the page from the
 * right, or from the bottom on phones.
 *
 * Mount with key={series.id}. Ticks are saved by useSeriesTracker; the rest goes through
 * the same callbacks as the cards.
 */
export default function SeriesPanel({
    series,
    docked = true,
    onClose,
    onStatusChange,
    onRatingChange,
    onWatchedEpisodesChange,
    onShowInCollection,
    onEdit,
    onDelete,
}) {
    const { tracker, loading, error, retry } = useSeriesTracker(series, { isOwner: true });
    const [view, setView] = useState('list');
    const [expanded, setExpanded] = useState(false);
    const panelRef = useRef(null);
    useOverlay(!docked && !expanded, panelRef, onClose);

    useEffect(() => {
        try {
            if (localStorage.getItem(VIEW_STORAGE_KEY) === 'tiles') setView('tiles');
        } catch { /* storage blocked: keep the default */ }
    }, []);

    const changeView = (value) => {
        setView(value);
        try {
            localStorage.setItem(VIEW_STORAGE_KEY, value);
        } catch { /* storage blocked: the choice lasts until reload */ }
    };

    const ready = !loading && !error;
    const { total, watchedCount, percent } = tracker;
    const next = ready ? tracker.upNext : nextEpisodeFor(series);
    const nextCode = next ? formatEpisodeCode(next) : '';
    const hasNext = ready ? !!tracker.upNext : watchedCount < total;
    // Without an episode list (still loading, custom series) the count itself goes up by one
    const markNext = () =>
        ready ? tracker.markNext() : onWatchedEpisodesChange?.(series.id, (series.watchedEpisodes || 0) + 1, series);

    return (
        <>
            {!docked && (
                <div className="fixed inset-0 z-40 bg-slate-950/60 animate-fade-in" onClick={onClose} aria-hidden="true" />
            )}

            <aside
                ref={panelRef}
                tabIndex={-1}
                role={docked ? undefined : 'dialog'}
                aria-modal={docked ? undefined : true}
                aria-label={`${series.title}: episodes`}
                className={`flex flex-col outline-none bg-slate-100 dark:bg-slate-950 ${
                    docked
                        ? 'sticky top-0 h-dvh w-[392px] shrink-0'
                        : 'fixed z-40 inset-x-0 bottom-0 h-[90dvh] rounded-t-2xl animate-sheet-in sm:inset-y-0 sm:left-auto sm:right-0 sm:h-auto sm:w-[392px] sm:rounded-none'
                }`}
            >
                <div className="shrink-0 px-4 pt-3">
                    <div className="flex items-center justify-between -mr-2">
                        <SegmentedControl size="sm" aria-label="Episode view" options={VIEW_OPTIONS} value={view} onChange={changeView} />
                        <div className="flex items-center">
                            {ready && (
                                <span className="hidden sm:block">
                                    <IconButton icon={FiMaximize2} label="Open large view" size="sm" onClick={() => setExpanded(true)} />
                                </span>
                            )}
                            <SeriesCardMenu
                                manageOnly
                                title={series.title}
                                size="sm"
                                onEdit={() => onEdit?.(series)}
                                onDelete={() => onDelete?.(series.id)}
                            />
                            <IconButton icon={FiX} label="Close panel" size="sm" onClick={onClose} />
                        </div>
                    </div>

                    <div className="mt-3 flex gap-4">
                        <button
                            type="button"
                            onClick={() => onShowInCollection?.(series.id)}
                            title="Show in collection"
                            aria-label={`Show ${series.title} in the collection`}
                            className="relative w-[84px] h-[126px] shrink-0 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                        >
                            <Poster src={series.imageUrl} alt="" className="absolute inset-0 w-full h-full" />
                        </button>
                        <div className="min-w-0 flex-1 space-y-2">
                            <h2 className="font-display text-xl leading-tight font-bold text-slate-900 dark:text-white line-clamp-3">
                                {series.title}
                            </h2>
                            <StreamingBadge showData={series} variant="soft" />
                            <Select
                                size="sm"
                                value={series.status}
                                onChange={(e) => onStatusChange?.(series.id, e.target.value)}
                                aria-label="Status"
                                className="w-40"
                            >
                                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </Select>
                            <RatingStars
                                rating={series.rating}
                                size="lg"
                                className="-ml-0.5"
                                onChange={(value) => onRatingChange?.(series.id, value)}
                            />
                        </div>
                    </div>

                    <ProgressBar percent={percent} showLabel={false} className="mt-4" />
                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                        {watchedCount} of {total || '?'} episodes watched
                    </p>

                    {hasNext && (
                        <Button variant="primary" icon={FiCheck} fullWidth onClick={markNext} className="mt-3">
                            {nextCode ? `Mark ${nextCode} watched` : 'Mark next episode watched'}
                        </Button>
                    )}
                </div>

                {loading && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                        <FiLoader className="w-5 h-5 animate-spin" />
                        <p className="text-sm">Loading episodes…</p>
                    </div>
                )}

                {error && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 px-8 text-center">
                        <FiAlertCircle className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                        <p className="text-sm text-slate-600 dark:text-slate-300">{TRACKER_ERRORS[error]}</p>
                        {error === 'failed' && <Button size="sm" icon={FiRotateCw} onClick={retry}>Try again</Button>}
                    </div>
                )}

                {ready && (
                    <>
                        <SeasonTabs tracker={tracker} className="mt-3" />
                        <SeasonHeader tracker={tracker} className="border-b-0 sm:!px-4" />
                        {/* Starts at the top again when another season is opened */}
                        <div key={tracker.activeSeason} className={`flex-1 min-h-0 overflow-y-auto overscroll-contain pb-4 ${view === 'tiles' ? 'px-3' : ''}`}>
                            {view === 'tiles' ? <EpisodeTiles tracker={tracker} /> : <EpisodeTable tracker={tracker} showHeader={false} />}
                        </div>
                    </>
                )}
            </aside>

            {expanded && <EpisodeTracker tracker={tracker} onClose={() => setExpanded(false)} />}
        </>
    );
}
