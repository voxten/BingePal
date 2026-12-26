import { FiCalendar, FiCompass, FiLayers, FiShuffle } from 'react-icons/fi';

export const NAV_ITEMS = [
    { key: 'collection', href: '/', label: 'My Collection', icon: FiLayers },
    { key: 'explore', href: '/explore', label: 'Explore', icon: FiCompass },
    { key: 'schedule', href: '/schedule', label: 'Schedule', icon: FiCalendar },
    { key: 'roulette', href: '/roulette', label: 'Roulette', icon: FiShuffle },
];
