"use client";

import { useMemo, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { IconButton } from '../ui/Button';
import Card from '../ui/Card';
import Poster from '../ui/Poster';
import SectionHeader from '../ui/SectionHeader';
import ScheduleRow from './ScheduleRow';
import { formatEpisodeCode, parseAirDate } from '../../services/episodeRules';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_PER_DAY = 3;
const itemKey = (item) => item.userSeriesId || item.seriesId;

/**
 * Weeks (Monday first) of a month as rows of day numbers; null outside the month.
 * Starts with the week of `fromDay`, so the current month doesn't open with weeks already gone.
 */
function monthDays(year, month, fromDay = 1) {
    const lead = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    return cells.slice(Math.floor((lead + fromDay - 1) / 7) * 7);
}

function DayEpisode({ item, onOpen }) {
    const ep = item.nextEpisode;
    return (
        <button
            type="button"
            onClick={() => onOpen(item)}
            title={`${item.title} ${formatEpisodeCode(ep)}${ep.airtime ? `, ${ep.airtime}` : ''}`}
            className="flex w-full items-start gap-2 rounded-lg p-1 text-left transition-colors cursor-pointer hover:bg-white dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
            <Poster src={item.imageUrl} alt="" className="hidden lg:block w-8 h-12 shrink-0 rounded" />
            <span className="min-w-0">
                <span className="block text-xs leading-tight font-semibold text-slate-900 dark:text-white line-clamp-2 break-words">{item.title}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400 tabular-nums">{formatEpisodeCode(ep)}</span>
            </span>
        </button>
    );
}

/** One month of upcoming episodes, and everything after that month as a "Later" list. */
export default function ScheduleCalendar({ items, onOpen, className = '' }) {
    const [offset, setOffset] = useState(0);
    const [openDay, setOpenDay] = useState(null);
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const year = first.getFullYear();
    const month = first.getMonth();
    const fromDay = offset === 0 ? today.getDate() : 1;
    const cells = useMemo(() => monthDays(year, month, fromDay), [year, month, fromDay]);

    const dated = items
        .map((item) => ({ item, date: parseAirDate(item.nextEpisode?.airdate) }))
        .filter(({ date }) => date);
    const byDay = {};
    dated.forEach(({ item, date }) => {
        if (date.getFullYear() === year && date.getMonth() === month) (byDay[date.getDate()] ||= []).push(item);
    });
    const later = dated.filter(({ date }) => date >= new Date(year, month + 1, 1)).map(({ item }) => item);

    const move = (step) => {
        setOffset((n) => n + step);
        setOpenDay(null);
    };

    return (
        <div className={className}>
            <div className="flex items-center gap-2 mb-3">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mr-2" aria-live="polite">
                    {first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                </h2>
                <IconButton icon={FiChevronLeft} label="Previous month" variant="secondary" size="sm" disabled={offset === 0} onClick={() => move(-1)} />
                <IconButton icon={FiChevronRight} label="Next month" variant="secondary" size="sm" disabled={later.length === 0} onClick={() => move(1)} />
            </div>

            <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAYS.map((d) => (
                    <div key={d} className="px-2 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">{d}</div>
                ))}
                {cells.map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} />;
                    const isToday = offset === 0 && day === today.getDate();
                    const isPast = offset === 0 && day < today.getDate();
                    const episodes = byDay[day] || [];
                    const shown = openDay === day ? episodes : episodes.slice(0, MAX_PER_DAY);
                    return (
                        <div
                            key={day}
                            className={`min-w-0 min-h-24 rounded-xl p-1.5 ${isPast ? '' : 'bg-slate-100 dark:bg-slate-900'} ${
                                isToday ? 'ring-2 ring-accent-600 dark:ring-accent-400' : ''
                            }`}
                        >
                            <div className={`px-1 mb-1 text-xs tabular-nums ${
                                isToday
                                    ? 'font-bold text-accent-700 dark:text-accent-300'
                                    : isPast ? 'text-slate-400 dark:text-slate-400/60' : 'text-slate-500 dark:text-slate-400'
                            }`}>
                                {day}{isToday && ' · Today'}
                            </div>
                            {shown.map((item) => <DayEpisode key={itemKey(item)} item={item} onOpen={onOpen} />)}
                            {episodes.length > shown.length && (
                                <button
                                    type="button"
                                    onClick={() => setOpenDay(day)}
                                    className="px-1 text-xs font-medium text-accent-700 dark:text-accent-300 hover:underline cursor-pointer"
                                >
                                    {episodes.length - shown.length} more
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {later.length > 0 && (
                <section className="mt-8 space-y-3">
                    <SectionHeader title="Later" count={later.length} />
                    <Card padding="none" className="overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                        {later.map((item) => <ScheduleRow key={itemKey(item)} item={item} onOpen={() => onOpen(item)} />)}
                    </Card>
                </section>
            )}
        </div>
    );
}
