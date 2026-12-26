"use client";

import { FiCheck } from 'react-icons/fi';
import { formatAirDate, formatAirDateRelative, isAired, summaryText } from '../../services/episodeRules';
import { CheckCircle, LockLine, UpNextBadge, UpToHereButton, episodeMeta, episodeTitle } from './TrackerParts';

// Sizes follow the container (window or side panel), not the screen.
// #, title, aired, length, actions. When narrow: #, title (date underneath), actions.
const COLS = 'grid grid-cols-[2rem_minmax(0,1fr)_auto] @lg:grid-cols-[2.5rem_minmax(0,1fr)_7.5rem_4rem_4.5rem] items-center gap-x-3';

function AiredCell({ ep, lock }) {
    if (!ep.airdate) return <span className="text-slate-500 dark:text-slate-400">TBA</span>;
    const relative = lock && !isAired(ep) ? formatAirDateRelative(ep.airdate) : '';
    return (
        <span className="flex flex-col">
            <span>{formatAirDate(ep.airdate)}</span>
            {relative && <span className="text-[11px] text-accent-700 dark:text-accent-300">{relative}</span>}
        </span>
    );
}

function EpisodeRow({ tracker: t, ep }) {
    const { isWatched, lock, canToggle, isUpNext, canMarkUpTo } = t.episodeState(ep);
    const title = episodeTitle(ep);
    // Premiere out but episode 2 isn't: the date is in the past, so say why it's locked
    const premiereLock = lock && isAired(ep);

    return (
        // The whole row toggles on click; the tick button is the keyboard/screen-reader control
        <div
            onClick={canToggle ? () => t.toggleEpisode(ep.trackerId) : undefined}
            title={lock || undefined}
            className={`group ${COLS} px-4 @lg:px-5 py-2.5 transition-colors ${
                canToggle ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40' : lock ? 'cursor-not-allowed' : ''
            }`}
        >
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">{ep.number}</span>

            <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                        title={summaryText(ep.summary) || undefined}
                        className={`text-sm font-medium ${
                            isWatched || lock ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                    >
                        {title}
                    </span>
                    {isUpNext && <UpNextBadge />}
                </p>
                {/* No date column when narrow */}
                <p className="@lg:hidden mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {lock ? <LockLine lock={lock} /> : episodeMeta(ep)}
                </p>
                {premiereLock && (
                    <p className="hidden @lg:block mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <LockLine lock={lock} />
                    </p>
                )}
            </div>

            <span className="hidden @lg:block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                <AiredCell ep={ep} lock={lock} />
            </span>
            <span className="hidden @lg:block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {ep.runtime ? `${ep.runtime} min` : '—'}
            </span>

            <div className="flex items-center justify-end gap-1">
                {canMarkUpTo && <UpToHereButton tracker={t} ep={ep} />}
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        t.toggleEpisode(ep.trackerId);
                    }}
                    disabled={!canToggle}
                    aria-pressed={isWatched}
                    aria-label={`${isWatched ? 'Unmark' : 'Mark'} E${ep.number} ${title}`}
                    className="p-0.5 rounded-full cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/60"
                >
                    <CheckCircle isWatched={isWatched} lock={!isWatched && lock} />
                </button>
            </div>
        </div>
    );
}

/** List view: one row per episode in fixed columns, no stills. */
export default function EpisodeTable({ tracker: t, showHeader = true }) {
    return (
        <div className="@container">
            {showHeader && <div
                className={`${COLS} sticky top-0 z-10 px-4 @lg:px-5 h-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400`}
            >
                <span>#</span>
                <span>Title</span>
                <span className="hidden @lg:block">Aired</span>
                <span className="hidden @lg:block">Length</span>
                <span className="flex justify-end pr-1.5">
                    <FiCheck className="w-3.5 h-3.5" aria-label="Watched" />
                </span>
            </div>}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {t.current.episodes.map((ep) => (
                    <EpisodeRow key={ep.trackerId} tracker={t} ep={ep} />
                ))}
            </div>
        </div>
    );
}
