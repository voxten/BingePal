"use client";

import { FiCalendar, FiCheckCircle, FiPlus } from 'react-icons/fi';
import Poster from '../ui/Poster';
import Badge from '../ui/Badge';
import { IconButton } from '../ui/Button';
import ProgressBar from '../ui/ProgressBar';
import RatingStars from '../ui/RatingStars';
import StatusBadge, { STATUS_CONFIG } from '../ui/StatusBadge';
import StreamingBadge from '../ui/StreamingBadge';
import { formatNextSeason, formatEpisodeCode, nextEpisodeFor } from '../../services/episodeRules';
import SeriesCardMenu from './SeriesCardMenu';
import useStreamingProvider from '../../hooks/useStreamingProvider';

/** "Up next S3E7", the announced season, or "Finished". */
function NextCell({ data, next, watched, total }) {
    if (watched < total) {
        if (!next) return <span className="text-xs text-slate-500 dark:text-slate-400">—</span>;
        return (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {watched === 0 ? 'Start' : 'Up next'}{' '}
                <span className="font-medium text-slate-900 dark:text-slate-100">{formatEpisodeCode(next)}</span>
            </span>
        );
    }
    if (data.nextSeason?.number) {
        return (
            <Badge tone="accent" icon={FiCalendar} title={`Season ${data.nextSeason.number} announced`}>
                {formatNextSeason(data.nextSeason)}
            </Badge>
        );
    }
    if (total === 0) return null;
    return (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <FiCheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Finished
        </span>
    );
}

/**
 * "List" layout of My Collection: one row per series. Columns drop out as the list
 * narrows (it shares the page with the panel); on a phone the row is poster, title, "status · progress" and the actions.
 * Same callbacks as SeriesCard.
 */
export default function SeriesListRow({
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
    const seasons = data.seasons || 1;
    const next = nextEpisodeFor(data);
    const nextCode = formatEpisodeCode(next);
    const caughtUp = total > 0 && watched >= total;
    const provider = useStreamingProvider(data);
    const payload = { id: seriesId, ...data };

    const posterClass = 'relative w-11 h-16 @xl:w-12 @xl:h-[72px] shrink-0 rounded-md overflow-hidden bg-slate-200 dark:bg-slate-800';

    return (
        <div
            id={`series-card-${seriesId}`}
            className={`flex items-center gap-3 @xl:gap-4 px-3 py-2.5 scroll-mt-24 transition-colors duration-300 ${
                isHighlighted ? 'bg-accent-50 dark:bg-accent-500/10' : isSelected ? 'bg-slate-100 dark:bg-slate-800/60' : ''
            }`}
        >
            {isOwner ? (
                <button
                    type="button"
                    onClick={() => onOpenTracker?.(payload)}
                    aria-label={`Open episodes of ${data.title}`}
                    className={`${posterClass} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400`}
                >
                    <Poster src={data.imageUrl} alt="" className="absolute inset-0 w-full h-full" />
                </button>
            ) : (
                <div className={posterClass}>
                    <Poster src={data.imageUrl} alt="" className="absolute inset-0 w-full h-full" />
                </div>
            )}

            <div className="min-w-0 flex-1">
                <h3 className="text-sm leading-snug font-semibold text-slate-900 dark:text-white line-clamp-2" title={data.title}>
                    {data.title}
                </h3>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums min-w-0">
                    {/* Phone: status and progress; the columns on the right are hidden */}
                    <span className="@xl:hidden inline-flex items-center gap-1.5 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot}`} />
                        <span className="truncate">{status.label}</span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        {caughtUp && data.nextSeason?.number ? (
                            <span className="inline-flex items-center gap-1 text-accent-700 dark:text-accent-300 truncate">
                                <FiCalendar className="w-3 h-3 shrink-0" />
                                {formatNextSeason(data.nextSeason, { short: true })}
                            </span>
                        ) : (
                            <span className="shrink-0">{watched}/{total || '?'}</span>
                        )}
                    </span>
                    <span className="hidden @xl:inline-flex items-center gap-1.5 min-w-0">
                        {provider && <StreamingBadge providerName={provider} variant="soft" />}
                        <span className="truncate">{seasons} {seasons === 1 ? 'season' : 'seasons'}</span>
                    </span>
                </div>
            </div>

            <div className="hidden @xl:block w-28 shrink-0">
                <StatusBadge status={data.status} variant="subtle" />
            </div>

            <div className="hidden @2xl:block w-44 shrink-0">
                <ProgressBar size="sm" watchedEpisodes={watched} totalEpisodes={total} />
            </div>

            <div className="hidden @4xl:flex w-40 shrink-0">
                <NextCell data={data} next={next} watched={watched} total={total} />
            </div>

            <div className="hidden @5xl:block shrink-0">
                <RatingStars
                    rating={rating}
                    readOnly={!isOwner}
                    onChange={isOwner ? (value) => onRatingChange?.(seriesId, value) : undefined}
                />
            </div>

            {isOwner && (
                <div className="flex items-center shrink-0 -mr-1">
                    <IconButton
                        icon={FiPlus}
                        label={watched >= total ? 'Nothing left to watch' : nextCode ? `Mark ${nextCode} watched` : 'Mark next episode watched'}
                        size="sm"
                        disabled={watched >= total}
                        onClick={() => onWatchedEpisodesChange?.(seriesId, watched + 1, data)}
                    />
                    <SeriesCardMenu
                        title={data.title}
                        status={data.status}
                        rating={rating}
                        size="sm"
                        onStatusChange={(value) => onStatusChange?.(seriesId, value)}
                        onRatingChange={(value) => onRatingChange?.(seriesId, value)}
                        onOpenTracker={() => onOpenTracker?.(payload)}
                        onEdit={() => onEdit?.(payload)}
                        onDelete={() => onDelete?.(seriesId)}
                    />
                </div>
            )}
        </div>
    );
}

/** Bordered container for the rows. No overflow-hidden, so the "⋯" menu can escape it. */
export function SeriesListContainer({ children }) {
    return (
        <div className="@container rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {children}
        </div>
    );
}
