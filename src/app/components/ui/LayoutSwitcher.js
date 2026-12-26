"use client";

import { FiSquare, FiGrid, FiList } from 'react-icons/fi';
import SegmentedControl from './SegmentedControl';

const LAYOUT_OPTIONS = {
    vertical: { value: 'vertical', label: 'Poster', icon: FiSquare, title: 'Poster view (2:3)' },
    wide: { value: 'wide', label: 'Wide', icon: FiGrid, title: 'Wide view (landscape)' },
    list: { value: 'list', label: 'List', icon: FiList, title: 'List view (one row per series)' },
};

// layouts: which options to offer, in order. My Collection adds 'list'; Explore keeps the default.
export default function LayoutSwitcher({ cardLayout, setCardLayout, layouts = ['vertical', 'wide'], iconOnly = false, className = '' }) {
    return (
        <SegmentedControl
            aria-label="Card layout"
            options={layouts
                .map((key) => LAYOUT_OPTIONS[key])
                .filter(Boolean)
                .map((o) => (iconOnly ? { ...o, label: undefined, ariaLabel: o.label } : o))}
            value={cardLayout}
            onChange={setCardLayout}
            className={className}
        />
    );
}
