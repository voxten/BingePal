import { useState } from 'react';
import SeriesCard from '../../app/components/series/SeriesCard';
import SeriesPosterCard from '../../app/components/series/SeriesPosterCard';
import SeriesListRow, { SeriesListContainer } from '../../app/components/series/SeriesListRow';
import { MOCK_CARDS } from './mockCards';

/**
 * Local state for the stories, so +1, status and rating can be clicked.
 * Mirrors the app: reaching the last episode completes the series.
 */
export function useMockCollection(initial = MOCK_CARDS) {
    const [items, setItems] = useState(initial);

    const update = (id, fn) => setItems((prev) => prev.map((s) => (s.id === id ? { ...s, ...fn(s) } : s)));

    return {
        items,
        setWatched: (id, value) =>
            update(id, (s) => {
                const watched = Math.max(0, Math.min(Number(value) || 0, s.totalEpisodes));
                const status = watched === s.totalEpisodes && s.totalEpisodes > 0 ? 'completed' : s.status;
                return { watchedEpisodes: watched, status };
            }),
        setStatus: (id, status) => update(id, () => ({ status })),
        setRating: (id, rating) => update(id, () => ({ rating })),
        remove: (id) => setItems((prev) => prev.filter((s) => s.id !== id)),
    };
}

/** Page wrapper for a card story: a short caption above the cards. */
export function StoryFrame({ title, caption, children }) {
    return (
        <div className="p-4 sm:p-8 max-w-[1400px] mx-auto">
            <div className="mb-6 max-w-2xl">
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
                {caption && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{caption}</p>}
            </div>
            {children}
        </div>
    );
}

// Same grids as SeriesList
const GRID = {
    vertical: 'grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-6',
    wide: 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-5',
};

/** The My Collection views with mock data: layout = 'vertical' (Poster) | 'wide' | 'list'. */
export default function MockCollection({ items, layout = 'vertical', isOwner = true }) {
    const c = useMockCollection(items);
    const [openMenu, setOpenMenu] = useState(null);

    const props = (s) => ({
        series: s,
        isOwner,
        onStatusChange: c.setStatus,
        onRatingChange: c.setRating,
        onWatchedEpisodesChange: (id, value) => c.setWatched(id, value),
        onDelete: c.remove,
    });

    if (layout === 'list') {
        return (
            <SeriesListContainer>
                {c.items.map((s) => <SeriesListRow key={s.id} {...props(s)} />)}
            </SeriesListContainer>
        );
    }

    if (layout === 'wide') {
        return (
            <div className={GRID.wide}>
                {c.items.map((s) => (
                    <SeriesCard
                        key={s.id}
                        {...props(s)}
                        cardLayout="wide"
                        isOpenStatusMenu={openMenu === s.id}
                        onToggleStatusMenu={setOpenMenu}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className={GRID.vertical}>
            {c.items.map((s) => <SeriesPosterCard key={s.id} {...props(s)} />)}
        </div>
    );
}
