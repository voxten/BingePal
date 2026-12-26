"use client";

import Link from 'next/link';
import AccountMenu from './layout/AccountMenu';
import Brand from './layout/Brand';
import { NAV_ITEMS } from './layout/navItems';

/** Phone version of the sidebar: logo and account on top, pages underneath. */
export default function Navbar({ activeTab = 'collection' }) {
    return (
        <header className="md:hidden sticky top-0 z-30 bg-slate-100 dark:bg-slate-950">
            <div className="flex items-center justify-between h-14 px-4">
                <Brand />
                <AccountMenu variant="compact" />
            </div>
            <nav aria-label="Main" className="flex justify-between gap-4 px-4 overflow-x-auto no-scrollbar">
                {NAV_ITEMS.map(({ key, href, label }) => {
                    const active = activeTab === key;
                    return (
                        <Link
                            key={key}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={`h-11 inline-flex items-center text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                                active
                                    ? 'border-accent-600 text-slate-900 dark:border-accent-400 dark:text-white'
                                    : 'border-transparent text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </nav>
        </header>
    );
}
