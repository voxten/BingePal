"use client";

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import { NAV_ITEMS } from './navItems';
import { STATUS_CONFIG } from '../ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import useStatusCounts from '../../hooks/useStatusCounts';

const ITEM = 'flex items-center gap-2.5 h-10 px-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/60';
const ACTIVE = 'bg-white text-slate-900 dark:bg-slate-800 dark:text-white';
const IDLE = 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white';

const STATUSES = [
    { value: '', label: 'All', dot: 'bg-slate-900 dark:bg-white' },
    ...Object.entries(STATUS_CONFIG).map(([value, c]) => ({ value, label: c.label, dot: c.dot })),
];

/** Collection filter by status. Each one is a link (/?status=…), so it works from every page. */
function StatusLinks({ userId, onCollection }) {
    const current = useSearchParams().get('status') || '';
    const counts = useStatusCounts(userId);

    return (
        <nav aria-label="Status" className="mt-6">
            <p className="px-2.5 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">Status</p>
            {STATUSES.map(({ value, label, dot }) => {
                const active = onCollection && current === value;
                return (
                    <Link
                        key={value || 'all'}
                        href={value ? `/?status=${value}` : '/'}
                        aria-current={active ? 'true' : undefined}
                        className={`${ITEM} ${active ? ACTIVE : IDLE}`}
                    >
                        <span className={`w-2 h-2 mx-1 rounded-full shrink-0 ${dot}`} />
                        <span className="flex-1">{label}</span>
                        {counts && <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{counts[value] || 0}</span>}
                    </Link>
                );
            })}
        </nav>
    );
}

/** Left column on tablets and up: pages, statuses and the account. Phones get Navbar instead. */
export default function Sidebar({ activeTab }) {
    const { user } = useAuth();

    return (
        <aside className="hidden md:flex sticky top-0 h-dvh w-[232px] shrink-0 flex-col bg-slate-100 dark:bg-slate-950">
            <Brand className="px-6 pt-6 pb-5" />

            <div className="flex-1 min-h-0 overflow-y-auto px-3.5">
                <nav aria-label="Main" className="space-y-0.5">
                    {NAV_ITEMS.map(({ key, href, label, icon: Icon }) => (
                        <Link
                            key={key}
                            href={href}
                            aria-current={activeTab === key ? 'page' : undefined}
                            className={`${ITEM} ${activeTab === key ? ACTIVE : IDLE}`}
                        >
                            <Icon className="w-[18px] h-[18px] shrink-0" />
                            {label}
                        </Link>
                    ))}
                </nav>
                {user && <StatusLinks userId={user.uid} onCollection={activeTab === 'collection'} />}
            </div>

            <div className="p-3.5">
                <AccountMenu active={activeTab === 'profile'} />
            </div>
        </aside>
    );
}
