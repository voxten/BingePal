"use client";

import { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiEdit2, FiMoreHorizontal, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import Button, { IconButton } from './ui/Button';
import ConfirmDialog from './ui/ConfirmDialog';
import Popover from './ui/Popover';
import Poster from './ui/Poster';
import SectionHeader from './ui/SectionHeader';
import {
    clearAllRecentWatched,
    formatTimeAgo,
    getTVMazeEpisodes,
    removeRecentWatched,
} from '../services/recentWatchedService';
import { formatEpisodeCode, nextEpisodeFor, nextPosition } from '../services/episodeRules';

const MENU_ITEM = 'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer';

/** Stills of the next episodes, keyed by series id (TVMaze lists are cached). */
function useNextEpisodes(entries) {
    const [episodes, setEpisodes] = useState({});

    useEffect(() => {
        let alive = true;
        entries.forEach(async ({ series }) => {
            const position = nextPosition(series);
            const list = position && (await getTVMazeEpisodes(series.tvmazeId));
            if (alive && list) setEpisodes((prev) => ({ ...prev, [series.id]: list[position - 1] || null }));
        });
        return () => { alive = false; };
    }, [entries]);

    return episodes;
}

/**
 * Recently watched series with their next episode: click opens the episodes, "+" marks the next
 * one. Series with nothing left to watch go to the end. "⋯" removes entries or clears the history.
 */
export default function ContinueWatching({ userId, recent, selectedId, onOpen, onMarkNext }) {
    const [editing, setEditing] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [confirmClear, setConfirmClear] = useState(false);

    const entries = useMemo(
        () => [...recent.filter((e) => nextPosition(e.series)), ...recent.filter((e) => !nextPosition(e.series))],
        [recent]
    );
    const visible = useMemo(() => (showAll || editing ? entries : entries.slice(0, 3)), [entries, showAll, editing]);
    const nextEpisodes = useNextEpisodes(visible);

    if (entries.length === 0) return null;

    return (
        <section aria-label="Continue watching">
            <SectionHeader
                title="Continue watching"
                actions={
                    <>
                        {editing ? (
                            <Button size="sm" icon={FiCheck} onClick={() => setEditing(false)}>Done</Button>
                        ) : entries.length > 3 && (
                            <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
                                {showAll ? 'Show less' : `Show all ${entries.length}`}
                            </Button>
                        )}
                        <Popover
                            open={menuOpen}
                            onClose={() => setMenuOpen(false)}
                            align="end"
                            width="w-56"
                            label="Watch history"
                            trigger={
                                <IconButton
                                    icon={FiMoreHorizontal}
                                    label="Watch history options"
                                    size="sm"
                                    aria-haspopup="menu"
                                    aria-expanded={menuOpen}
                                    onClick={() => setMenuOpen((v) => !v)}
                                />
                            }
                        >
                            <div className="p-1">
                                <button
                                    type="button"
                                    onClick={() => { setMenuOpen(false); setEditing(true); }}
                                    className={`${MENU_ITEM} text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60`}
                                >
                                    <FiEdit2 className="w-4 h-4" /> Remove entries
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setMenuOpen(false); setConfirmClear(true); }}
                                    className={`${MENU_ITEM} text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10`}
                                >
                                    <FiTrash2 className="w-4 h-4" /> Clear history
                                </button>
                            </div>
                        </Popover>
                    </>
                }
            />

            {/* One row you can swipe on phones, a grid from tablets up */}
            <div className="mt-2.5 -mx-4 px-4 py-0.5 flex gap-3 overflow-x-auto no-scrollbar sm:m-0 sm:mt-2.5 sm:p-0 sm:grid sm:overflow-visible sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
                {visible.map(({ key, series, watchedAt }) => {
                    const next = nextEpisodes[series.id];
                    const code = formatEpisodeCode(next || nextEpisodeFor(series));
                    const hasNext = !!nextPosition(series);
                    return (
                        <div
                            key={series.id}
                            className={`w-[260px] shrink-0 sm:w-auto flex items-center gap-2 rounded-xl p-2 bg-slate-100 dark:bg-slate-950 ${
                                selectedId === series.id ? 'ring-2 ring-accent-500 dark:ring-accent-400' : ''
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => onOpen(series.id)}
                                title={watchedAt ? `Last watched ${formatTimeAgo(watchedAt)}` : undefined}
                                className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                            >
                                <Poster
                                    src={(hasNext && next?.image?.medium) || series.imageUrl}
                                    fallbackSrc={series.imageUrl}
                                    className="w-20 h-[52px] shrink-0 rounded-md"
                                />
                                <span className="min-w-0">
                                    <span className="block text-sm leading-tight font-semibold text-slate-900 dark:text-white line-clamp-2">{series.title}</span>
                                    <span className="block mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                        {hasNext ? code || `Episode ${nextPosition(series)}` : 'All watched'}
                                    </span>
                                </span>
                            </button>
                            {editing ? (
                                <IconButton
                                    icon={FiX}
                                    label={`Remove ${series.title} from the history`}
                                    size="sm"
                                    disabled={!key}
                                    onClick={() => removeRecentWatched(userId, key)}
                                />
                            ) : hasNext && (
                                <IconButton
                                    icon={FiPlus}
                                    label={`Mark ${code || 'next episode'} of ${series.title} watched`}
                                    size="sm"
                                    onClick={() => onMarkNext(series)}
                                />
                            )}
                        </div>
                    );
                })}
            </div>

            <ConfirmDialog
                isOpen={confirmClear}
                title="Clear watch history?"
                description="This empties Continue watching. Your progress in each series stays as it is."
                confirmLabel="Clear history"
                onConfirm={async () => {
                    await clearAllRecentWatched(userId);
                    setConfirmClear(false);
                }}
                onCancel={() => setConfirmClear(false)}
            />
        </section>
    );
}
