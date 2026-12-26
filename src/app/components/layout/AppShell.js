"use client";

import { Suspense } from 'react';
import Navbar from '../Navbar';
import Sidebar from './Sidebar';

// Standard page padding; pages with `flush` set their own
export const PAGE_PADDING = 'px-4 sm:px-6 lg:px-8 py-6';

/** Sidebar (top bar on phones) + page. `flush`: the page handles padding and full-height columns itself. */
export default function AppShell({ activeTab, flush = false, children, className = '' }) {
    return (
        <div className="min-h-dvh bg-background text-foreground md:flex">
            <Navbar activeTab={activeTab} />
            {/* Suspense: the sidebar reads ?status= from the address */}
            <Suspense fallback={<div className="hidden md:block w-[232px] shrink-0 bg-slate-100 dark:bg-slate-950" />}>
                <Sidebar activeTab={activeTab} />
            </Suspense>
            <main className={`flex-1 min-w-0 ${flush ? '' : PAGE_PADDING} ${className}`}>
                {flush ? children : <div className="max-w-[1500px] mx-auto">{children}</div>}
            </main>
        </div>
    );
}
