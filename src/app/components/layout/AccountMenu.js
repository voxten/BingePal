"use client";

import { useState } from 'react';
import Link from 'next/link';
import { FiBarChart2, FiChevronUp, FiLogIn, FiLogOut, FiMoon, FiSun } from 'react-icons/fi';
import Button, { IconButton } from '../ui/Button';
import Popover from '../ui/Popover';
import TierAvatar from '../profile/TierAvatar';
import { useAuth } from '../../context/AuthContext';
import useTheme from '../../hooks/useTheme';
import useViewerLevel from '../../hooks/useViewerLevel';

const ITEM = 'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800';

/**
 * Who is signed in (avatar, name, level) with profile, theme and sign out.
 * Signed out: "Sign in" and the theme switch.
 * variant: 'sidebar' (full row, opens upwards) | 'compact' (avatar only, for the phone bar)
 */
export default function AccountMenu({ variant = 'sidebar', active = false }) {
    const { user, login, logout } = useAuth();
    const { dark, toggle } = useTheme();
    const level = useViewerLevel(user?.uid);
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    const compact = variant === 'compact';
    const ThemeIcon = dark ? FiSun : FiMoon;
    const themeLabel = dark ? 'Light theme' : 'Dark theme';

    if (!user) {
        return (
            <div className="flex items-center gap-2">
                <Button variant="primary" size={compact ? 'sm' : 'md'} icon={FiLogIn} onClick={login} className={compact ? 'order-2' : 'flex-1'}>
                    Sign in
                </Button>
                <IconButton icon={ThemeIcon} label={themeLabel} onClick={toggle} />
            </div>
        );
    }

    const name = user.displayName || user.email?.split('@')[0] || 'My profile';
    const levelText = level ? `Lv ${level.level} · ${level.tier.name}` : 'Profile and stats';

    return (
        <Popover
            open={open}
            onClose={close}
            side={compact ? 'bottom' : 'top'}
            align={compact ? 'end' : 'start'}
            width={compact ? 'w-60' : 'w-full'}
            label="Your account"
            trigger={
                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-label={`Your account: ${name}`}
                    className={`flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/60 ${
                        compact
                            ? 'rounded-full'
                            : `w-full rounded-xl p-2 transition-colors hover:bg-slate-200/70 dark:hover:bg-slate-800 ${active || open ? 'bg-slate-200/70 dark:bg-slate-800' : ''}`
                    }`}
                >
                    <TierAvatar size="md" photoURL={user.photoURL} name={name} tier={level?.tier} />
                    {!compact && (
                        <>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{name}</span>
                                <span className="block text-xs text-slate-500 dark:text-slate-400 tabular-nums">{levelText}</span>
                            </span>
                            <FiChevronUp className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                        </>
                    )}
                </button>
            }
        >
            <div className="p-1.5">
                {compact && (
                    <div className="px-2.5 pt-1 pb-2">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{name}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400 tabular-nums">{levelText}</p>
                    </div>
                )}
                <Link href="/profile" onClick={close} className={ITEM}>
                    <FiBarChart2 className="w-4 h-4" /> Profile and stats
                </Link>
                <button type="button" onClick={toggle} className={ITEM}>
                    <ThemeIcon className="w-4 h-4" /> {themeLabel}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        close();
                        logout();
                    }}
                    className={ITEM}
                >
                    <FiLogOut className="w-4 h-4" /> Sign out
                </button>
            </div>
        </Popover>
    );
}
