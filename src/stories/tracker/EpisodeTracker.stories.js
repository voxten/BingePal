import { useMemo, useState } from 'react';
import Button from '../../app/components/ui/Button';
import { countEpisodes } from '../../app/services/episodeRules';
import EpisodeTracker from '../../app/components/tracker/EpisodeTracker';
import useEpisodeTracker from '../../app/hooks/useEpisodeTracker';
import { StoryFrame } from '../cards/MockCollection';
import { SCENARIOS } from './mockEpisodes';
import TrackerBefore from './legacy/TrackerBefore';

const CAPTIONS = {
    tracker:
        'The app’s tracker with TVMaze data; ticks stay in the story. Tiles or List (top right; remembered unless the story fixes it). “Up next” is the episode after the last one ticked, ⇈ marks everything up to that episode, locked episodes say when they air. One progress bar only, in the window header.',
    before: 'The tracker before the redesign: up to 3–4 tile columns next to the seasons column, so titles and dates got cut off.',
};

function TrackerStory({ layout, scenario, isOwner, view, state }) {
    const s = SCENARIOS[scenario];
    // The stored count the app has before TVMaze answers (shown while loading)
    const series = useMemo(
        () => ({ ...s.series, totalEpisodes: countEpisodes(s.episodes, { ended: s.series.showStatus === 'Ended' }).totalEpisodes }),
        [s]
    );
    const tracker = useEpisodeTracker({
        series,
        episodes: state === 'ready' ? s.episodes : null,
        isOwner,
        // Positions 1…n, like watchedEpisodesList in Firestore
        initialWatched: Array.from({ length: s.watched }, (_, i) => i + 1),
        initialSeason: s.initialSeason,
    });
    const [open, setOpen] = useState(true);
    const close = () => setOpen(false);

    return (
        <StoryFrame title={layout === 'before' ? 'Before' : 'Episode tracker'} caption={CAPTIONS[layout]}>
            <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
            <Button onClick={() => setOpen(true)}>Open tracker</Button>
            {open &&
                (layout === 'before' ? (
                    <TrackerBefore tracker={tracker} onClose={close} />
                ) : (
                    <EpisodeTracker
                        tracker={tracker}
                        loading={state === 'loading'}
                        error={state === 'error' ? 'Failed to fetch episodes' : ''}
                        initialView={view === 'remembered' ? undefined : view}
                        onClose={close}
                    />
                ))}
        </StoryFrame>
    );
}

export default {
    title: 'Tracker/Episodes',
    args: { layout: 'tracker', scenario: 'ended', isOwner: true, view: 'tiles', state: 'ready' },
    argTypes: {
        layout: { control: 'inline-radio', options: ['tracker', 'before'] },
        scenario: { control: 'select', options: Object.keys(SCENARIOS) },
        isOwner: { control: 'boolean' },
        view: { control: 'inline-radio', options: ['tiles', 'list', 'remembered'] },
        state: { control: 'inline-radio', options: ['ready', 'loading', 'error'] },
    },
    // A new scenario, owner flag or state starts from fresh ticks
    render: (args) => <TrackerStory key={`${args.scenario}-${args.isOwner}-${args.state}`} {...args} />,
};

const phone = { viewport: { value: 'phone', isRotated: false } };

export const Tiles = { name: 'Tiles' };
export const List = { name: 'List', args: { view: 'list' } };
export const Remembered = { name: 'Remembered view', args: { view: 'remembered' } };

export const AiringTiles = { name: 'Airing · Tiles', args: { scenario: 'airing' } };
export const AiringList = { name: 'Airing · List', args: { scenario: 'airing', view: 'list' } };
export const Premiere = { name: 'New season premiere', args: { scenario: 'premiere' } };
export const Long = { name: 'Long show · List', args: { scenario: 'long', view: 'list' } };
export const ReadOnly = { name: 'Read-only (profile)', args: { isOwner: false } };
export const Loading = { name: 'Loading', args: { state: 'loading' } };
export const ErrorState = { name: 'Error', args: { state: 'error' } };

export const PhoneTiles = { name: 'Phone · Tiles', globals: phone, args: { scenario: 'airing' } };
export const PhoneList = { name: 'Phone · List', globals: phone, args: { scenario: 'airing', view: 'list' } };

export const Before = { name: 'Before (old)', args: { layout: 'before' } };
