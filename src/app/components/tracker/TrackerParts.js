"use client";

// Pieces shared by the tracker's two views (tiles and list). They read the object from useEpisodeTracker.
import { FiCalendar, FiCheck, FiChevronsUp, FiClock } from 'react-icons/fi';
import Button, { IconButton } from '../ui/Button';
import Badge from '../ui/Badge';
import { formatAirDate } from '../../services/episodeRules';

export const episodeTitle = (ep) => ep.name || `Episode ${ep.number}`;

/** '20 Jan 2008 · 60 min' (date and runtime, whatever is known). */
export const episodeMeta = (ep) =>
    [formatAirDate(ep.airdate), ep.runtime && `${ep.runtime} min`].filter(Boolean).join(' · ');

/** After a season's name: ✓ when done, a clock when nothing counts yet, else 4/13. */
function SeasonCount({ s, active }) {
    if (s.isComplete) return <FiCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500" aria-label="watched" />;
    if (s.isUpcoming) return <FiClock className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-label="upcoming" />;
    return (
        <span className={`text-xs tabular-nums ${active ? 'text-slate-500 dark:text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {s.watched}/{s.total}
        </span>
    );
}

/** Underlined season tabs (same look as StatusTabs); 'S1' when narrow. Scrolls sideways when there are many. */
export function SeasonTabs({ tracker: t, className = '' }) {
    return (
        <div className={`@container shrink-0 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 ${className}`}>
            <div role="tablist" aria-label="Seasons" className="flex items-center gap-1 px-3 sm:px-4 min-w-max">
                {t.seasons.map((key) => {
                    const s = t.season(key);
                    const active = key === t.activeSeason;
                    return (
                        <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => t.setActiveSeason(key)}
                            className={`relative -mb-px inline-flex items-center gap-2 h-10 px-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800 ${
                                active
                                    ? 'border-accent-500 text-slate-900 dark:text-white'
                                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:border-slate-700'
                            }`}
                        >
                            <span className="@lg:hidden">S{key}</span>
                            <span className="hidden @lg:inline">Season {key}</span>
                            <SeasonCount s={s} active={active} />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

const SIDEBAR_ACTIVE = 'bg-slate-100 text-slate-900 font-medium dark:bg-slate-800 dark:text-white';
const SIDEBAR_IDLE = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

/** Desktop seasons column with air years and counts; collapses to nothing when closed. */
export function SeasonSidebar({ tracker: t, open }) {
    return (
        <div
            className={`hidden md:flex flex-col shrink-0 overflow-hidden border-r border-slate-200 dark:border-slate-800 transition-all ease-in-out ${
                open ? 'w-48 opacity-100 p-3' : 'w-0 opacity-0 p-0 border-r-0 pointer-events-none'
            }`}
        >
            <span className="px-2.5 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Seasons</span>
            <div className="space-y-0.5 overflow-y-auto flex-grow">
                {t.seasons.map((key) => {
                    const s = t.season(key);
                    const active = key === t.activeSeason;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => t.setActiveSeason(key)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer ${
                                active ? SIDEBAR_ACTIVE : SIDEBAR_IDLE
                            }`}
                        >
                            <span className="min-w-0">
                                <span className="block">Season {key}</span>
                                {s.years && (
                                    <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400 tabular-nums">{s.years}</span>
                                )}
                            </span>
                            <SeasonCount s={s} active={active} />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/** 'Season 2', air years, count and the season button. No progress bar: the window header has the only one. */
export function SeasonHeader({ tracker: t, className = '' }) {
    const s = t.current;
    const epCount = s.episodes.length;
    const detail = s.isUpcoming ? 'Counts once 2 episodes are out' : `${s.watched} of ${s.total} watched`;

    return (
        <div className={`shrink-0 px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 ${className}`}>
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Season {s.key}</h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {[s.years, `${epCount} ${epCount === 1 ? 'episode' : 'episodes'}`, detail].filter(Boolean).join(' · ')}
                    </p>
                </div>
                {t.isOwner && !s.isUpcoming && (
                    <Button size="sm" icon={s.isComplete ? undefined : FiCheck} onClick={() => t.toggleSeason(s.key)}>
                        {s.isComplete ? 'Unmark season' : 'Mark season watched'}
                    </Button>
                )}
            </div>
        </div>
    );
}

/**
 * The tick circle: filled when watched, outlined when it can be ticked, dashed with a clock
 * when the episode doesn't count yet. Purely visual; the parent is the button.
 */
export function CheckCircle({ isWatched, lock, className = '' }) {
    if (isWatched) {
        return (
            <span className={`w-6 h-6 shrink-0 rounded-full bg-accent-600 text-white dark:bg-accent-400 dark:text-accent-950 flex items-center justify-center ${className}`}>
                <FiCheck className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
        );
    }
    if (lock) {
        return (
            <span className={`w-6 h-6 shrink-0 rounded-full border border-dashed border-slate-300 text-slate-400 dark:border-slate-700 dark:text-slate-400 flex items-center justify-center ${className}`}>
                <FiClock className="w-3 h-3" />
            </span>
        );
    }
    return (
        <span
            className={`w-6 h-6 shrink-0 rounded-full border-2 border-slate-300 text-transparent group-hover:border-accent-500 group-hover:text-accent-500 dark:border-slate-600 flex items-center justify-center transition-colors ${className}`}
        >
            <FiCheck className="w-3.5 h-3.5" strokeWidth={3} />
        </span>
    );
}

export function UpNextBadge() {
    return (
        <Badge tone="accent" className="shrink-0">
            Up next
        </Badge>
    );
}

/** Why a locked episode can't be ticked: 'Airs Fri 28 Nov · in 5 days' | 'Date TBA' | …, with a calendar icon. */
export function LockLine({ lock }) {
    return (
        <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <FiCalendar className="w-3 h-3 shrink-0" />
            {lock}
        </span>
    );
}

/** "Watched up to here" (⇈): shown on hover with a mouse, always on touch screens. */
export function UpToHereButton({ tracker: t, ep, className = '' }) {
    return (
        <IconButton
            icon={FiChevronsUp}
            size="xs"
            label="Mark watched up to here"
            onClick={(e) => {
                e.stopPropagation();
                t.markUpTo(ep.trackerId);
            }}
            className={`pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 ${className}`}
        />
    );
}
