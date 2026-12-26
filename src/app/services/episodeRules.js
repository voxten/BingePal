/**
 * Pure episode helpers (no Firebase), shared by the app and Storybook.
 */

// Bump when the counting rule changes: catalog docs with an older value get re-counted.
export const COUNT_RULE = 2;

// A new season counts once this many of its episodes are out.
const NEW_SEASON_MIN_AIRED = 2;

const seasonOf = (ep) => Number(ep?.season) || 1;

/** True when a TVMaze episode has aired (episodes without a date haven't). */
export function isAired(ep, now = Date.now()) {
    if (ep?.airstamp) {
        const t = Date.parse(ep.airstamp);
        if (!Number.isNaN(t)) return t <= now;
    }
    const date = parseAirDate(ep?.airdate);
    return !!date && date.getTime() <= now;
}

/**
 * Counts a TVMaze episode list the way BingePal tracks it:
 *  - only episodes that have aired count; announced ones (future date or TBA) don't,
 *  - the latest season (unless it's the first, or the show has ended) counts only once
 *    2 of its episodes are out, so a premiere-only or placeholder season doesn't reopen
 *    finished series.
 * The count runs up to the last counted episode by list position, because the tracker
 * stores watched episodes as positions (1, 2, 3…) in the full TVMaze list.
 *
 * Returns { totalEpisodes, seasons, seasonEpisodes: [per-season counts], nextSeason: { number, premiereDate } | null }.
 */
export function countEpisodes(episodes, { ended = false, now = Date.now() } = {}) {
    const list = Array.isArray(episodes) ? episodes : [];

    let counted = 0;
    list.forEach((ep, i) => {
        if (isAired(ep, now)) counted = i + 1;
    });

    if (counted > 0 && !ended) {
        const lastSeason = seasonOf(list[counted - 1]);
        const firstSeason = Math.min(...list.slice(0, counted).map(seasonOf));
        if (lastSeason > firstSeason) {
            const airedInLast = list
                .slice(0, counted)
                .filter((ep) => seasonOf(ep) === lastSeason && isAired(ep, now)).length;
            if (airedInLast < NEW_SEASON_MIN_AIRED) {
                counted = list.findIndex((ep) => seasonOf(ep) === lastSeason);
            }
        }
    }

    const countedList = list.slice(0, counted);
    const seasons = countedList.length > 0 ? Math.max(...countedList.map(seasonOf)) : 0;
    const seasonEpisodes = Array.from({ length: seasons }, () => 0);
    countedList.forEach((ep) => {
        seasonEpisodes[seasonOf(ep) - 1] += 1;
    });

    // First season after the counted ones, if TVMaze already lists it
    let nextSeason = null;
    if (counted > 0) {
        const firstEp = list.find((ep) => seasonOf(ep) > seasons);
        if (firstEp) nextSeason = { number: seasonOf(firstEp), premiereDate: firstEp.airdate || null };
    }

    return { totalEpisodes: counted, seasons, seasonEpisodes, nextSeason };
}

const DATE_LONG = { day: 'numeric', month: 'short', year: 'numeric' };
const DATE_SHORT = { day: 'numeric', month: 'short' };

/** 'YYYY-MM-DD' -> local Date (TVMaze airdates have no time zone). */
export function parseAirDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

/** '2027-03-12' -> '12 Mar 2027'. The UI is English, so the locale is fixed. */
export function formatAirDate(dateStr, { short = false } = {}) {
    const date = parseAirDate(dateStr);
    if (!date) return '';
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return date.toLocaleDateString('en-GB', short && sameYear ? DATE_SHORT : DATE_LONG);
}

function isPast(dateStr, now = Date.now()) {
    const date = parseAirDate(dateStr);
    return !!date && date.getTime() <= now;
}

/**
 * Label for an announced season that doesn't count yet:
 *   'S5 · 12 Mar 2027' | 'S5 · date TBA' | 'S5 · airing' (premiere is out, episode 2 isn't).
 * `short` drops the year for dates in the current year and shortens TBA, for chips on posters.
 */
export function formatNextSeason(nextSeason, { short = false } = {}) {
    if (!nextSeason?.number) return '';
    return `S${nextSeason.number} · ${formatNextSeasonWhen(nextSeason, { short })}`;
}

/** Only the "when" part: '12 Mar 2027' | 'date TBA' | 'airing'. */
export function formatNextSeasonWhen(nextSeason, { short = false } = {}) {
    if (!nextSeason?.number) return '';
    if (!nextSeason.premiereDate) return short ? 'TBA' : 'date TBA';
    if (isPast(nextSeason.premiereDate)) return 'airing';
    return formatAirDate(nextSeason.premiereDate, { short });
}

/**
 * Next episode to watch from per-season counts, e.g. ([10, 10, 8], 13) -> { season: 2, number: 4 }.
 * Returns null when everything counted is watched or the counts are unknown.
 */
export function nextEpisodeOf(seasonEpisodes, watchedEpisodes = 0) {
    if (!Array.isArray(seasonEpisodes) || seasonEpisodes.length === 0) return null;
    let before = 0;
    for (let i = 0; i < seasonEpisodes.length; i++) {
        const count = Number(seasonEpisodes[i]) || 0;
        if (watchedEpisodes < before + count) {
            return { season: i + 1, number: watchedEpisodes - before + 1 };
        }
        before += count;
    }
    return null;
}

/**
 * Position (1-based) of the episode to watch next: the one after the latest watched, or the first
 * unwatched one when the latest is already the end. Null when everything counted is watched.
 * The cards, their "+" button and the tracker all use this order.
 */
export function nextPosition(series) {
    const total = Number(series?.totalEpisodes) || 0;
    const watched = Array.isArray(series?.watchedEpisodesList) ? series.watchedEpisodesList : [];
    if (watched.length === 0) {
        const count = Number(series?.watchedEpisodes) || 0;
        return count < total ? count + 1 : null;
    }
    const last = Math.max(...watched);
    if (last < total) return last + 1;
    const done = new Set(watched);
    for (let id = 1; id <= total; id++) if (!done.has(id)) return id;
    return null;
}

/**
 * Next episode for a merged series object. Only trusts the stored per-season counts when they
 * add up to totalEpisodes (custom series and not-yet-recounted ones don't have them).
 */
export function nextEpisodeFor(series) {
    const counts = series?.seasonEpisodes;
    if (!Array.isArray(counts) || counts.length === 0) return null;
    const sum = counts.reduce((a, b) => a + (Number(b) || 0), 0);
    if (sum !== Number(series.totalEpisodes)) return null;
    const position = nextPosition(series);
    return position == null ? null : nextEpisodeOf(counts, position - 1);
}

/** { season: 2, number: 6 } -> 'S2E6' */
export function formatEpisodeCode(ep) {
    return ep ? `S${ep.season}E${ep.number}` : '';
}

/* ---------- Episode tracker ----------
 * The tracker stores watched episodes as positions (trackerId 1, 2, 3…) in the full TVMaze
 * list. `countedTotal` is how many of those positions count (from countEpisodes); null means
 * the count isn't known yet, and then everything counts.
 */

/** Adds trackerId (1-based list position) to a TVMaze episode list. */
export function indexEpisodes(episodes) {
    return (Array.isArray(episodes) ? episodes : []).map((ep, i) => ({ ...ep, trackerId: i + 1 }));
}

/** { '1': [...], '2': [...] } from an indexed list, seasons in list order. */
export function groupBySeason(indexed) {
    return indexed.reduce((acc, ep) => {
        const key = String(seasonOf(ep));
        (acc[key] = acc[key] || []).push(ep);
        return acc;
    }, {});
}

const isCountedEp = (ep, countedTotal) => countedTotal == null || ep.trackerId <= countedTotal;

const DAY = 24 * 60 * 60 * 1000;

function daysFromToday(dateStr, now = Date.now()) {
    const date = parseAirDate(dateStr);
    if (!date) return null;
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    return Math.round((date.getTime() - today.getTime()) / DAY);
}

/**
 * Relative day label for dates close to today: 'today' | 'tomorrow' | 'yesterday' |
 * 'in 5 days' | '3 days ago' | 'in 3 weeks' | '2 weeks ago'. Empty for dates further out.
 */
export function formatAirDateRelative(dateStr, now = Date.now()) {
    const days = daysFromToday(dateStr, now);
    if (days == null) return '';
    if (days === 0) return 'today';
    if (days === 1) return 'tomorrow';
    if (days === -1) return 'yesterday';
    const abs = Math.abs(days);
    let span;
    if (abs < 14) span = `${abs} days`;
    else if (abs <= 56) span = `${Math.round(abs / 7)} weeks`;
    else return '';
    return days > 0 ? `in ${span}` : `${span} ago`;
}

/** 'Fri 12 Dec' (adds the year when it isn't this year). */
export function formatAirDay(dateStr) {
    const date = parseAirDate(dateStr);
    if (!date) return '';
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return date.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        ...(sameYear ? {} : { year: 'numeric' }),
    }).replace(',', '');
}

/**
 * Why an episode can't be ticked yet, or null when it counts:
 * 'Airs Fri 12 Dec · in 5 days' | 'Date TBA' | 'Counts once episode 2 is out'.
 */
export function lockReasonFor(ep, countedTotal, now = Date.now()) {
    if (isCountedEp(ep, countedTotal)) return null;
    if (!isAired(ep, now)) {
        if (!ep.airdate) return 'Date TBA';
        const relative = formatAirDateRelative(ep.airdate, now);
        return `Airs ${formatAirDay(ep.airdate)}${relative ? ` · ${relative}` : ''}`;
    }
    return `Counts once episode ${NEW_SEASON_MIN_AIRED} is out`;
}

/**
 * The episode to watch next: the one after the latest watched (or the first one when
 * nothing is watched yet). At the end of the list it falls back to the first skipped episode.
 * Null when everything that counts is watched.
 */
export function nextUnwatchedEpisode(indexed, watchedIds, countedTotal) {
    const watched = watchedIds instanceof Set ? watchedIds : new Set(watchedIds || []);
    let last = 0;
    watched.forEach((id) => {
        if (id > last) last = id;
    });
    const next = indexed.find((ep) => ep.trackerId > last && !watched.has(ep.trackerId));
    if (next && isCountedEp(next, countedTotal)) return next;
    return indexed.find((ep) => isCountedEp(ep, countedTotal) && !watched.has(ep.trackerId)) || null;
}

/** trackerIds of every counted episode up to and including `trackerId` ("watched up to here"). */
export function idsUpTo(indexed, trackerId, countedTotal) {
    return indexed
        .filter((ep) => ep.trackerId <= trackerId && isCountedEp(ep, countedTotal))
        .map((ep) => ep.trackerId);
}

/** Watched / counted numbers for one season's episodes. */
export function seasonProgress(seasonEps, watchedIds, countedTotal) {
    const watched = watchedIds instanceof Set ? watchedIds : new Set(watchedIds || []);
    const counted = (seasonEps || []).filter((ep) => isCountedEp(ep, countedTotal));
    const watchedCount = counted.filter((ep) => watched.has(ep.trackerId)).length;
    return {
        watched: watchedCount,
        total: counted.length,
        isComplete: counted.length > 0 && watchedCount === counted.length,
        // Nothing in this season counts yet (announced, or only the premiere is out)
        isUpcoming: counted.length === 0,
    };
}

/** '2008' or '2008–2009' from a season's air dates; '' when none are known. */
export function seasonAirYears(seasonEps) {
    const years = (seasonEps || [])
        .map((ep) => parseAirDate(ep.airdate)?.getFullYear())
        .filter(Boolean);
    if (years.length === 0) return '';
    const first = Math.min(...years);
    const last = Math.max(...years);
    return first === last ? String(first) : `${first}–${last}`;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };

/** TVMaze summary HTML ('<p>Walter <b>…</b></p>') -> plain text. */
export function summaryText(html) {
    if (!html || typeof html !== 'string') return '';
    return html
        .replace(/<[^>]+>/g, ' ')
        .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, name) => ENTITIES[name])
        .replace(/\s+/g, ' ')
        .trim();
}
