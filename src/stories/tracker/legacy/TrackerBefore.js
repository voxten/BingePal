// Copy of the EpisodesModal layout as of 2026-11-21 (without Firebase), kept for comparison.
import { useState } from 'react';
import { FiCheck, FiCheckCircle, FiSidebar } from 'react-icons/fi';
import StreamingBadge from '../../../app/components/ui/StreamingBadge';
import Modal from '../../../app/components/ui/Modal';
import Button, { IconButton } from '../../../app/components/ui/Button';
import Badge from '../../../app/components/ui/Badge';
import Poster from '../../../app/components/ui/Poster';
import ProgressBar from '../../../app/components/ui/ProgressBar';
import { formatAirDate } from '../../../app/services/episodeRules';

const SEASON_ITEM_ACTIVE = 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white';
const SEASON_ITEM_IDLE = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

export default function TrackerBefore({ tracker: t, onClose }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const { series, current } = t;

    return (
        <Modal
            onClose={onClose}
            size="xl"
            scrollBody={false}
            bodyClassName="flex flex-col md:flex-row"
            panelClassName="h-[92vh] sm:h-[85vh]"
            headerStart={
                <span className="hidden md:block -ml-1.5">
                    <IconButton
                        icon={FiSidebar}
                        label="Toggle seasons panel"
                        size="sm"
                        pressed={isSidebarOpen}
                        onClick={() => setIsSidebarOpen((prev) => !prev)}
                    />
                </span>
            }
            title={
                <span className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{series.title}</span>
                    <StreamingBadge showData={series} variant="soft" />
                </span>
            }
            description={
                <span className="tabular-nums">
                    {t.watchedCount} of {t.countedTotal} watched · {t.percent}%
                </span>
            }
            headerBottom={<ProgressBar percent={t.percent} showLabel={false} size="sm" />}
        >
            {/* Mobile season selector */}
            <div className="md:hidden flex items-center gap-1.5 px-3 py-2.5 overflow-x-auto border-b border-slate-200 dark:border-slate-800 shrink-0 no-scrollbar">
                {t.seasons.map((key) => {
                    const { isComplete } = t.season(key);
                    const isActive = t.activeSeason === key;
                    return (
                        <button
                            key={key}
                            onClick={() => t.setActiveSeason(key)}
                            className={`flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                isActive ? SEASON_ITEM_ACTIVE : SEASON_ITEM_IDLE
                            }`}
                        >
                            <span>Season {key}</span>
                            {isComplete && <FiCheck className="w-3.5 h-3.5 text-emerald-500" />}
                        </button>
                    );
                })}
            </div>

            {/* Desktop seasons sidebar */}
            <div
                className={`hidden md:flex flex-col shrink-0 overflow-hidden border-r border-slate-200 dark:border-slate-800 transition-all ease-in-out ${
                    isSidebarOpen ? 'w-56 opacity-100 p-3' : 'w-0 opacity-0 p-0 border-r-0 pointer-events-none'
                }`}
            >
                <span className="px-2.5 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Seasons</span>
                <div className="space-y-0.5 overflow-y-auto flex-grow">
                    {t.seasons.map((key) => {
                        const { watched, total, isComplete, isUpcoming } = t.season(key);
                        const isActive = t.activeSeason === key;
                        return (
                            <button
                                key={key}
                                onClick={() => t.setActiveSeason(key)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer ${
                                    isActive ? `${SEASON_ITEM_ACTIVE} font-medium` : SEASON_ITEM_IDLE
                                }`}
                            >
                                <span className="flex items-center gap-2 truncate">
                                    <span>Season {key}</span>
                                    {isComplete && <FiCheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                                </span>
                                <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                    {isUpcoming ? 'Upcoming' : `${watched}/${total}`}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Episodes panel */}
            <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Season {t.activeSeason}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {current.isUpcoming
                                ? 'Upcoming · counts once 2 episodes are out'
                                : `${current.watched} of ${current.total} watched`}
                        </p>
                    </div>
                    {t.isOwner && !current.isUpcoming && (
                        <Button size="sm" icon={current.isComplete ? undefined : FiCheck} onClick={() => t.toggleSeason(t.activeSeason)}>
                            {current.isComplete ? 'Unmark season' : 'Mark season watched'}
                        </Button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-3 sm:p-5">
                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${isSidebarOpen ? 'xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'} gap-3`}>
                        {current.episodes.map((ep) => {
                            const { isWatched, lock: locked, canToggle } = t.episodeState(ep);
                            const airDateFormatted = formatAirDate(ep.airdate);
                            return (
                                <button
                                    key={ep.trackerId}
                                    onClick={() => t.toggleEpisode(ep.trackerId)}
                                    disabled={!canToggle}
                                    aria-pressed={isWatched}
                                    title={locked || undefined}
                                    className={`group flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                                        canToggle ? 'cursor-pointer' : locked ? 'cursor-not-allowed' : 'cursor-default'
                                    } ${
                                        isWatched
                                            ? 'border-accent-200 bg-accent-50/60 dark:border-accent-500/30 dark:bg-accent-500/5'
                                            : locked
                                                ? 'border-dashed border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40'
                                                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                                    }`}
                                >
                                    <div className="relative w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                                        <Poster
                                            src={ep.image?.medium || ep.image?.original}
                                            fallbackSrc={series.imageUrl}
                                            alt={ep.name || `Episode ${ep.number}`}
                                            className={`absolute inset-0 w-full h-full ${isWatched || locked ? 'opacity-60' : ''} ${locked && !isWatched ? 'grayscale' : ''}`}
                                        />
                                        <div className="absolute top-1 left-1">
                                            <Badge variant="overlay">E{ep.number}</Badge>
                                        </div>
                                        {isWatched ? (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <span className="w-7 h-7 rounded-full bg-accent-600 text-white flex items-center justify-center ring-2 ring-white/30">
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
                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={`text-sm font-medium truncate ${
                                                isWatched || locked ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'
                                            }`}
                                        >
                                            {ep.name || `Episode ${ep.number}`}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                                            {locked || [ep.runtime && `${ep.runtime} min`, airDateFormatted].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </Modal>
    );
}
