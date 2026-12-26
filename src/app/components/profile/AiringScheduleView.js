"use client";

import { useState, useEffect } from 'react';
import { FiCalendar } from 'react-icons/fi';
import { getUpcomingSchedule, groupByAirWindow } from '../../services/airingScheduleService';
import Poster from '../ui/Poster';
import ScheduleCalendar from '../schedule/ScheduleCalendar';
import Card from '../ui/Card';
import SectionHeader from '../ui/SectionHeader';
import EmptyState from '../ui/EmptyState';
import ScheduleRow from '../schedule/ScheduleRow';

function ScheduleSkeleton() {
    return (
        <Card padding="none" className="divide-y divide-slate-100 dark:divide-slate-800">
            {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-4 px-4 py-3 animate-pulse">
                    <div className="w-10 h-[60px] rounded-md bg-slate-200 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/60" />
                    </div>
                    <div className="hidden sm:block h-3.5 w-20 rounded bg-slate-100 dark:bg-slate-800/60" />
                </div>
            ))}
        </Card>
    );
}

export default function AiringScheduleView({ allSeries = [], filterStatus = 'all', onOpenTracker }) {
    const [loading, setLoading] = useState(true);
    const [scheduleData, setScheduleData] = useState({
        upcoming: [],
        ongoingNoDate: [],
        ended: []
    });

    useEffect(() => {
        let isMounted = true;
        setLoading(true);

        getUpcomingSchedule(allSeries)
            .then(data => {
                if (!isMounted) return;
                setScheduleData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Error fetching airing schedule:', err);
                if (isMounted) setLoading(false);
            });

        return () => { isMounted = false; };
    }, [allSeries]);

    const matchesFilter = (item) => filterStatus === 'all' || item.userStatus === filterStatus;
    const filteredUpcoming = scheduleData.upcoming.filter(matchesFilter);
    const filteredOngoing = scheduleData.ongoingNoDate.filter(matchesFilter);
    const upcomingGroups = groupByAirWindow(filteredUpcoming);

    // Open the tracker with the full series record (the schedule item lacks tvmazeId and watch progress)
    const openTracker = (item) => {
        if (!onOpenTracker) return;
        const source = allSeries.find(s => s.id === item.userSeriesId || s.seriesId === item.seriesId);
        onOpenTracker(source || { id: item.seriesId, ...item });
    };

    if (loading) {
        return <ScheduleSkeleton />;
    }

    if (filteredUpcoming.length === 0 && filteredOngoing.length === 0) {
        return (
            <EmptyState
                icon={FiCalendar}
                title="Nothing scheduled"
                description="None of these series have announced new episodes. Check back later."
            />
        );
    }

    return (
        <div className="space-y-10">
            {filteredUpcoming.length === 0 ? (
                <Card padding="sm" className="text-sm text-slate-500 dark:text-slate-400">
                    No confirmed air dates yet for these series.
                </Card>
            ) : (
                <>
                {/* A month needs room: from tablets up the calendar, on phones the same episodes as a list */}
                <ScheduleCalendar items={filteredUpcoming} onOpen={openTracker} className="hidden md:block" />
                <div className="md:hidden space-y-8">
                {upcomingGroups.map(group => (
                    <section key={group.key} className="space-y-3">
                        <SectionHeader title={group.label} count={group.items.length} />
                        <Card padding="none" className="overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                            {group.items.map(item => (
                                <ScheduleRow
                                    key={item.seriesId}
                                    item={item}
                                    showCountdown={group.key !== 'today' && group.key !== 'tomorrow'}
                                    onOpen={() => openTracker(item)}
                                />
                            ))}
                        </Card>
                    </section>
                ))}
                </div>
                </>
            )}

            {filteredOngoing.length > 0 && (
                <section className="space-y-3">
                    <SectionHeader
                        title="Returning, date TBA"
                        count={filteredOngoing.length}
                        description="Still running, but the next episode hasn't been dated yet."
                    />
                    <div className="grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-x-3 gap-y-5">
                        {filteredOngoing.map(item => (
                            <button
                                key={item.userSeriesId || item.seriesId}
                                type="button"
                                onClick={() => openTracker(item)}
                                aria-label={`Open episodes of ${item.title}`}
                                className="block min-w-0 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                            >
                                <Poster src={item.imageUrl} alt="" className="w-full aspect-[2/3] rounded-lg" />
                                <span className="mt-1.5 block text-xs leading-snug font-medium text-slate-900 dark:text-white line-clamp-2">{item.title}</span>
                                {item.network && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.network}</span>}
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
