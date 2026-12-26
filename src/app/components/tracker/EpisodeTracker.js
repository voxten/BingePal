"use client";

import { useEffect, useState } from 'react';
import { FiAlertCircle, FiGrid, FiList, FiLoader, FiSidebar } from 'react-icons/fi';
import Modal from '../ui/Modal';
import { IconButton } from '../ui/Button';
import ProgressBar from '../ui/ProgressBar';
import SegmentedControl from '../ui/SegmentedControl';
import StreamingBadge from '../ui/StreamingBadge';
import EpisodeTiles from './EpisodeTiles';
import EpisodeTable from './EpisodeTable';
import { SeasonHeader, SeasonSidebar, SeasonTabs } from './TrackerParts';

const VIEW_STORAGE_KEY = 'bingepal:tracker-view';
const VIEW_OPTIONS = [
    { value: 'tiles', icon: FiGrid, title: 'Tiles' },
    { value: 'list', icon: FiList, title: 'List' },
];
const VIEWS = VIEW_OPTIONS.map((o) => o.value);

/**
 * The episode tracker window: seasons (side column on desktop, tabs on phones) and the
 * episodes as tiles or a list. Only displays `tracker` (from useEpisodeTracker).
 * The chosen view is remembered, unless `initialView` is given (Storybook).
 */
export default function EpisodeTracker({ tracker: t, loading = false, error = '', onClose, initialView }) {
    const [view, setView] = useState(initialView || 'tiles');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const ready = !loading && !error;

    // Read after mount so the server render and the first client render match
    useEffect(() => {
        if (initialView) return;
        try {
            const saved = localStorage.getItem(VIEW_STORAGE_KEY);
            if (VIEWS.includes(saved)) setView(saved);
        } catch { /* storage blocked: keep the default */ }
    }, [initialView]);

    const changeView = (value) => {
        setView(value);
        try {
            localStorage.setItem(VIEW_STORAGE_KEY, value);
        } catch { /* storage blocked: the choice lasts until the window closes */ }
    };

    return (
        <Modal
            onClose={onClose}
            size="xl"
            scrollBody={false}
            bodyClassName="flex flex-col md:flex-row"
            panelClassName="h-[92vh] sm:h-[85vh]"
            headerStart={
                ready && (
                    <span className="hidden md:block -ml-1.5">
                        <IconButton
                            icon={FiSidebar}
                            label="Toggle seasons panel"
                            size="sm"
                            pressed={isSidebarOpen}
                            onClick={() => setIsSidebarOpen((open) => !open)}
                        />
                    </span>
                )
            }
            headerActions={
                ready && (
                    <SegmentedControl size="sm" aria-label="Episode view" options={VIEW_OPTIONS} value={view} onChange={changeView} />
                )
            }
            title={
                <span className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{t.series.title}</span>
                    <StreamingBadge showData={t.series} variant="soft" />
                </span>
            }
            description={
                <span className="tabular-nums">
                    {t.watchedCount} of {t.total} watched · {t.percent}%
                </span>
            }
            headerBottom={<ProgressBar percent={t.percent} showLabel={false} size="sm" />}
        >
            {loading ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                    <FiLoader className="w-6 h-6 animate-spin" />
                    <p className="text-sm">Loading episodes…</p>
                </div>
            ) : error ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <FiAlertCircle className="w-6 h-6 text-rose-500" />
                    <p className="max-w-sm text-sm text-slate-600 dark:text-slate-400">{error}</p>
                </div>
            ) : (
                <>
                    <SeasonTabs tracker={t} className="md:hidden" />
                    <SeasonSidebar tracker={t} open={isSidebarOpen} />

                    <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
                        <SeasonHeader tracker={t} />
                        <div className={`flex-1 min-h-0 overflow-y-auto ${view === 'tiles' ? 'p-3 sm:p-5' : ''}`}>
                            {view === 'tiles' ? <EpisodeTiles tracker={t} wide={!isSidebarOpen} /> : <EpisodeTable tracker={t} />}
                        </div>
                    </div>
                </>
            )}
        </Modal>
    );
}
