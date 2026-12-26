"use client";

import { FiCalendar, FiPlus, FiStar } from 'react-icons/fi';
import Poster from '../ui/Poster';
import Badge from '../ui/Badge';
import StatusBadge, { STATUS_CONFIG } from '../ui/StatusBadge';
import { IconButton } from '../ui/Button';
import { getProgressColor } from '../ui/ProgressBar';
import { formatNextSeason, formatEpisodeCode, nextEpisodeFor } from '../../services/episodeRules';
import SeriesCardMenu from './SeriesCardMenu';

/**
 * "Poster" layout of My Collection. Nothing is printed on the image except one chip
 * (status, or the announced season once you're caught up) and a thin progress line.
 * Title and meta sit under the poster; the owner gets "+1" and a "⋯" menu.
 * Same callbacks as SeriesCard.
 */
export default function SeriesPosterCard({
    series,
    isOwner = false,
    isHighlighted = false,
    isSelected = false,
    onStatusChange,
    onRatingChange,
    onWatchedEpisodesChange,
    onOpenTracker,
    onEdit,
    onDelete
}) {
    const data = typeof series.data === 'function' ? series.data() : series;
    const seriesId = series.id || series.userSeriesId;
    const total = data.totalEpisodes || 0;
    const watched = data.watchedEpisodes || 0;
    const rating = data.rating || 0;
    const status = STATUS_CONFIG[data.status] || STATUS_CONFIG['plan-to-watch'];

    const percent = total > 0 ? Math.min(Math.round((watched / total) * 100), 100) : 0;
    const caughtUp = total > 0 && watched >= total;
    const next = nextEpisodeFor(data);
    const nextCode = formatEpisodeCode(next);
    const showReturning = caughtUp && data.nextSeason?.number;
    const payload = { id: seriesId, ...data };

    return (
        <article id={`series-card-${seriesId}`} className="min-w-0 scroll-mt-24">
            <div
                className={`relative aspect-[2/3] rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 transition-shadow duration-300 ${
                    isHighlighted
                        ? 'ring-4 ring-accent-500/60'
                        : isSelected ? 'ring-2 ring-offset-2 ring-accent-600 ring-offset-background dark:ring-accent-400' : ''
                }`}
            >
                <Poster src={data.imageUrl} alt={data.title} className="absolute inset-0 w-full h-full" />

                {isOwner && (
                    <button
                        type="button"
                        onClick={() => onOpenTracker?.(payload)}
                        aria-label={`Open episodes of ${data.title}`}
                        className="absolute inset-0 rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-400"
                    />
                )}

                <div className="absolute top-2 left-2 right-2 flex pointer-events-none">
                    {showReturning ? (
                        <Badge
                            variant="overlay"
                            tone="accent"
                            icon={FiCalendar}
                            title={`Season ${data.nextSeason.number} announced`}
                        >
                            {formatNextSeason(data.nextSeason, { short: true })}
                        </Badge>
                    ) : (
                        <StatusBadge status={data.status} />
                    )}
                </div>

                {watched > 0 && (
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-black/35 pointer-events-none">
                        <div className={`h-full ${getProgressColor(percent).bar}`} style={{ width: `${percent}%` }} />
                    </div>
                )}
            </div>

            <div className="mt-2 flex items-start gap-1">
                <h3 className="min-w-0 flex-1 text-sm leading-snug font-semibold text-slate-900 dark:text-white line-clamp-2" title={data.title}>
                    {data.title}
                </h3>

                {isOwner && (
                    <div className="flex items-center -mr-1.5 -mt-0.5 shrink-0">
                        {watched < total && (
                            <IconButton
                                icon={FiPlus}
                                label={nextCode ? `Mark ${nextCode} watched` : 'Mark next episode watched'}
                                size="xs"
                                onClick={() => onWatchedEpisodesChange?.(seriesId, watched + 1, data)}
                            />
                        )}
                        <SeriesCardMenu
                            title={data.title}
                            status={data.status}
                            rating={rating}
                            onStatusChange={(value) => onStatusChange?.(seriesId, value)}
                            onRatingChange={(value) => onRatingChange?.(seriesId, value)}
                            onOpenTracker={() => onOpenTracker?.(payload)}
                            onEdit={() => onEdit?.(payload)}
                            onDelete={() => onDelete?.(seriesId)}
                        />
                    </div>
                )}
            </div>
            {/* The status itself is on the chip; here only the dot, the next episode and the numbers */}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot}`} title={status.label} />
                <span>{[next && watched > 0 && nextCode, `${watched}/${total || '?'}`].filter(Boolean).join(' · ')}</span>
                {rating > 0 && (
                    <span className="inline-flex items-center gap-0.5">
                        <FiStar className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {rating}
                    </span>
                )}
            </div>
        </article>
    );
}
