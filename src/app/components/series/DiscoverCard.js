"use client";

import { FiExternalLink, FiPlus, FiX } from 'react-icons/fi';
import { STATUS_OPTIONS } from '../ui/StatusBadge';
import StreamingBadge from '../ui/StreamingBadge';
import Poster from '../ui/Poster';
import Button, { IconButton } from '../ui/Button';
import { Select } from '../ui/Field';

/**
 * A series that isn't in the collection yet (Explore). Built like SeriesPosterCard: clean
 * image, title and details underneath, then "Add" with a choice of the starting status.
 */
export default function DiscoverCard({
    item,
    type = 'catalog', // 'catalog' | 'tvmaze'
    cardLayout = 'vertical',
    isAdding = false,
    selectedStatus = 'plan-to-watch',
    isSubmitting = false,
    onStartAdding,
    onCancelAdding,
    onSelectStatus,
    onConfirmAdd
}) {
    const isTvmaze = type === 'tvmaze';
    const title = item.name || item.title || 'Untitled';
    const imageUrl = isTvmaze
        ? item.image?.original || item.image?.medium || ''
        : item.imageUrl || '';
    const imdbId = isTvmaze ? item.externals?.imdb : item.imdbId;
    const seasons = item.seasons || 1;

    const details = isTvmaze
        ? [item.premiered ? item.premiered.slice(0, 4) : 'TV show', item.genres?.[0]].filter(Boolean)
        : [`${seasons} ${seasons === 1 ? 'season' : 'seasons'}`, `${item.totalEpisodes || 0} eps`];

    return (
        <article className="flex flex-col min-w-0">
            <div className={`relative rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 ${cardLayout === 'vertical' ? 'aspect-[2/3]' : 'aspect-[4/3]'}`}>
                <Poster src={imageUrl} alt={title} className="absolute inset-0 w-full h-full" />
                <div className="absolute top-2 left-2 right-2 flex">
                    <StreamingBadge showData={item} />
                </div>
            </div>

            <h3 className="mt-2 text-sm leading-snug font-semibold text-slate-900 dark:text-white line-clamp-2" title={title}>
                {title}
            </h3>
            <div className="mt-0.5 mb-2.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{details.join(' · ')}</span>
                {imdbId && (
                    <a
                        href={`https://www.imdb.com/title/${imdbId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open on IMDb"
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2"
                    >
                        · IMDb <FiExternalLink className="w-3 h-3" />
                    </a>
                )}
            </div>

            <div className="mt-auto">
                {isAdding ? (
                    <div className="space-y-2 animate-fade-in">
                        <Select
                            size="sm"
                            value={selectedStatus}
                            onChange={(e) => onSelectStatus(e.target.value)}
                            aria-label="Starting status"
                        >
                            {STATUS_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </Select>
                        <div className="flex gap-1.5">
                            <Button variant="primary" size="sm" fullWidth loading={isSubmitting} onClick={onConfirmAdd}>
                                {isSubmitting ? 'Adding…' : 'Add'}
                            </Button>
                            <IconButton icon={FiX} label="Cancel" variant="secondary" size="sm" onClick={onCancelAdding} />
                        </div>
                    </div>
                ) : (
                    <Button size="sm" icon={FiPlus} fullWidth onClick={onStartAdding}>
                        {isTvmaze ? 'Import & add' : 'Add to list'}
                    </Button>
                )}
            </div>
        </article>
    );
}
