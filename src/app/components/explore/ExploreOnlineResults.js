"use client";

import DiscoverCard from '../series/DiscoverCard';
import SectionHeader from '../ui/SectionHeader';

export default function ExploreOnlineResults({
    results = [],
    cardLayout = 'vertical',
    addingSeriesId,
    selectedStatus,
    isSubmitting,
    onStartAdding,
    onCancelAdding,
    onSelectStatus,
    onImport
}) {
    if (!results || results.length === 0) return null;

    return (
        <div className="space-y-4">
            <SectionHeader
                title="From TVMaze"
                count={results.length}
                description="Not in the catalog yet. Importing adds them for everyone."
            />

            <div className={
                cardLayout === 'vertical'
                    ? "grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-4 gap-y-7"
                    : "grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-x-4 gap-y-7"
            }>
                {results.map((show) => (
                    <DiscoverCard
                        key={show.id}
                        item={show}
                        type="tvmaze"
                        cardLayout={cardLayout}
                        isAdding={addingSeriesId === `tv_${show.id}`}
                        selectedStatus={selectedStatus}
                        isSubmitting={isSubmitting}
                        onStartAdding={() => onStartAdding(`tv_${show.id}`)}
                        onCancelAdding={onCancelAdding}
                        onSelectStatus={onSelectStatus}
                        onConfirmAdd={() => onImport(show, selectedStatus)}
                    />
                ))}
            </div>
        </div>
    );
}
