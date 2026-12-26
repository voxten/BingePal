"use client";

import useSeriesTracker from '../hooks/useSeriesTracker';
import EpisodeTracker from './tracker/EpisodeTracker';

export const TRACKER_ERRORS = {
    'no-id': "This series isn't linked to TVMaze, so its episodes can't be listed.",
    failed: "Couldn't load the episodes from TVMaze. Try again in a moment.",
};

/** The episode tracker as a window. My Collection shows the same tracker in its side panel. */
export default function EpisodesModal({ series, onClose, isOwner }) {
    const { tracker, loading, error } = useSeriesTracker(series, { isOwner });
    return <EpisodeTracker tracker={tracker} loading={loading} error={TRACKER_ERRORS[error] || ''} onClose={onClose} />;
}
