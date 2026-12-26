"use client";

import { FiCheck } from 'react-icons/fi';
import Poster from '../ui/Poster';
import Badge from '../ui/Badge';
import { formatAirDate } from '../../services/episodeRules';
import { LockLine, UpNextBadge, UpToHereButton, episodeTitle } from './TrackerParts';

function EpisodeTile({ tracker: t, ep }) {
    const { isWatched, lock, canToggle, isUpNext, canMarkUpTo } = t.episodeState(ep);
    const title = episodeTitle(ep);

    return (
        <div className="group relative">
            <button
                type="button"
                onClick={() => t.toggleEpisode(ep.trackerId)}
                disabled={!canToggle}
                aria-pressed={isWatched}
                title={lock || undefined}
                className={`w-full h-full flex items-start gap-3 p-2.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/60 ${
                    canToggle ? 'cursor-pointer' : lock ? 'cursor-not-allowed' : 'cursor-default'
                } ${
                    isWatched
                        ? 'border-accent-200 bg-accent-50/60 dark:border-accent-500/30 dark:bg-accent-500/5'
                        : lock
                            ? 'border-dashed border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
            >
                <div className="relative w-28 aspect-video rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                    <Poster
                        src={ep.image?.medium || ep.image?.original}
                        fallbackSrc={t.series.imageUrl}
                        alt=""
                        className={`absolute inset-0 w-full h-full ${isWatched || lock ? 'opacity-60' : ''} ${lock && !isWatched ? 'grayscale' : ''}`}
                    />
                    <div className="absolute top-1 left-1">
                        <Badge variant="overlay">E{ep.number}</Badge>
                    </div>
                    {isWatched ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="w-7 h-7 rounded-full bg-accent-600 text-white dark:bg-accent-400 dark:text-accent-950 flex items-center justify-center ring-2 ring-white/30">
                                <FiCheck className="w-4 h-4" />
                            </span>
                        </div>
                    ) : canToggle ? (
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="w-7 h-7 rounded-full bg-black/55 backdrop-blur-md text-white/90 flex items-center justify-center ring-1 ring-white/20">
                                <FiCheck className="w-4 h-4" />
                            </span>
                        </div>
                    ) : null}
                </div>

                {/* pr-7 leaves room for the "up to here" button */}
                <div className="min-w-0 flex-1 pr-7">
                    {isUpNext && (
                        <div className="mb-1">
                            <UpNextBadge />
                        </div>
                    )}
                    <p
                        className={`text-sm font-medium leading-snug line-clamp-2 ${
                            isWatched || lock ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                    >
                        {title}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {lock ? (
                            <LockLine lock={lock} />
                        ) : (
                            <>
                                <span className="block">{formatAirDate(ep.airdate)}</span>
                                {ep.runtime && <span className="block">{ep.runtime} min</span>}
                            </>
                        )}
                    </p>
                </div>
            </button>

            {canMarkUpTo && <UpToHereButton tracker={t} ep={ep} className="absolute top-1.5 right-1.5" />}
        </div>
    );
}

/** Tiles view: 1 column in the side panel, 2 in the window, 3 when the seasons column is closed (`wide`). */
export default function EpisodeTiles({ tracker: t, wide = false }) {
    return (
        <div className="@container">
        <div className={`grid grid-cols-1 @xl:grid-cols-2 ${wide ? '@4xl:grid-cols-3' : ''} gap-3`}>
            {t.current.episodes.map((ep) => (
                <EpisodeTile key={ep.trackerId} tracker={t} ep={ep} />
            ))}
        </div>
        </div>
    );
}
