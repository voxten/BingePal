"use client";

import { useState } from 'react';
import { FiMoreHorizontal, FiCheck, FiList, FiEdit2, FiTrash2 } from 'react-icons/fi';
import Popover from '../ui/Popover';
import RatingStars from '../ui/RatingStars';
import { IconButton } from '../ui/Button';
import { STATUS_CONFIG } from '../ui/StatusBadge';

const ITEM = 'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer';
const ITEM_IDLE = 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60';
const GROUP_LABEL = 'px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400';

/**
 * "⋯" menu for the Poster card and the List row: status first (the most used),
 * then rating, then tracker / edit / remove. manageOnly: just edit and remove, for the
 * side panel, where the rest is already on screen.
 */
export default function SeriesCardMenu({
    title,
    status,
    rating = 0,
    onStatusChange,
    onRatingChange,
    onOpenTracker,
    onEdit,
    onDelete,
    size = 'xs',
    align = 'end',
    manageOnly = false,
}) {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    const run = (fn) => () => {
        close();
        fn?.();
    };

    return (
        <Popover
            open={open}
            onClose={close}
            align={align}
            width="w-56"
            label={title ? `Actions for ${title}` : 'Series actions'}
            trigger={
                <IconButton
                    icon={FiMoreHorizontal}
                    label={title ? `More actions for ${title}` : 'More actions'}
                    size={size}
                    pressed={open || undefined}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    onClick={() => setOpen((v) => !v)}
                />
            }
        >
            <div className="p-1">
                {!manageOnly && (
                <>
                <p className={GROUP_LABEL}>Status</p>
                {Object.entries(STATUS_CONFIG).map(([key, config]) => {
                    const selected = key === status;
                    return (
                        <button
                            key={key}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={run(() => onStatusChange?.(key))}
                            className={`${ITEM} justify-between ${
                                selected ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium' : ITEM_IDLE
                            }`}
                        >
                            <span className="flex items-center gap-2.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
                                {config.label}
                            </span>
                            {selected && <FiCheck className="w-4 h-4 text-accent-600 dark:text-accent-400" />}
                        </button>
                    );
                })}

                <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

                <p className={GROUP_LABEL}>Your rating</p>
                <div className="px-1.5 pb-1.5">
                    <RatingStars rating={rating} onChange={onRatingChange} size="md" />
                </div>

                <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

                <button type="button" onClick={run(onOpenTracker)} className={`${ITEM} ${ITEM_IDLE}`}>
                    <FiList className="w-4 h-4 text-slate-400" /> Episodes
                </button>
                </>
                )}
                <button type="button" onClick={run(onEdit)} className={`${ITEM} ${ITEM_IDLE}`}>
                    <FiEdit2 className="w-4 h-4 text-slate-400" /> Edit series
                </button>
                <button
                    type="button"
                    onClick={run(onDelete)}
                    className={`${ITEM} text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10`}
                >
                    <FiTrash2 className="w-4 h-4" /> Remove from collection
                </button>
            </div>
        </Popover>
    );
}
