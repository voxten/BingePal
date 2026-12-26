// Scenarios for the episode tracker stories, built from the TVMaze snapshot.
// Nothing here calls TVMaze or Firebase; "airing" dates are moved relative to today so the
// stories always show a mix of aired and locked episodes.
import { breakingBad, mentalist, severance } from './tvmazeSnapshot';

const POSTER = (path) => `https://static.tvmaze.com/uploads/images/original_untouched/${path}.jpg`;
const STILL = (path) => (path ? { medium: `https://static.tvmaze.com/uploads/images/medium_landscape/${path}.jpg` } : null);

const toEpisodes = (rows) =>
    rows.map(([season, number, name, airdate, runtime, still, summary]) => ({
        season,
        number,
        name,
        airdate,
        runtime,
        image: STILL(still),
        summary,
    }));

/** 'YYYY-MM-DD' for today + n days (local time, like TVMaze airdates). */
function dayOffset(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const BREAKING_BAD = { title: 'Breaking Bad', imageUrl: POSTER('501/1253519'), streamingService: 'AMC', showStatus: 'Ended' };
const MENTALIST = { title: 'The Mentalist', imageUrl: POSTER('0/1239'), streamingService: 'CBS', showStatus: 'Ended' };
const SEVERANCE = { title: 'Severance', imageUrl: POSTER('548/1371406'), streamingService: 'Apple TV+', showStatus: 'Running' };

/** Severance with season 2 re-dated around today: 5 out, then weekly, the last two TBA. */
function severanceAiring() {
    const offsets = [-28, -21, -14, -7, -1, 2, 9, 16, null, null];
    let i = 0;
    return toEpisodes(severance).map((ep) => {
        if (ep.season !== 2) return ep;
        const offset = offsets[i++];
        return { ...ep, airdate: offset == null ? null : dayOffset(offset) };
    });
}

/** Severance plus a made-up season 3 whose premiere is out but episode 2 isn't. */
function severancePremiere() {
    const s3 = [-2, 5, 12, null].map((offset, i) => ({
        season: 3,
        number: i + 1,
        name: null,
        airdate: offset == null ? null : dayOffset(offset),
        runtime: null,
        image: null,
        summary: null,
    }));
    return [...toEpisodes(severance), ...s3];
}

/**
 * series: what EpisodesModal gets (title, poster, provider, showStatus)
 * episodes: TVMaze-shaped list; watched: how many from the start are ticked
 */
export const SCENARIOS = {
    ended: {
        label: 'Breaking Bad · ended, halfway through season 2',
        series: BREAKING_BAD,
        episodes: toEpisodes(breakingBad),
        watched: 12,
        initialSeason: '2',
    },
    airing: {
        label: 'Severance · season 2 airing weekly',
        series: SEVERANCE,
        episodes: severanceAiring(),
        watched: 12,
        initialSeason: '2',
    },
    premiere: {
        label: 'Severance · season 3 premiere out, episode 2 next week',
        series: SEVERANCE,
        episodes: severancePremiere(),
        watched: 19,
        initialSeason: '3',
    },
    long: {
        label: 'The Mentalist · 7 seasons, 22–24 episodes each',
        series: MENTALIST,
        episodes: toEpisodes(mentalist),
        watched: 108,
        initialSeason: '5',
    },
};
