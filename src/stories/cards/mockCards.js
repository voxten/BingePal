// Series for the card prototypes. Posters are public TVMaze images; statuses, ratings and
// announced seasons are made up. No tvmazeId, so cards never call TVMaze from Storybook.
const POSTER = (path) => `https://static.tvmaze.com/uploads/images/original_untouched/${path}.jpg`;

const RAW = [
    { title: 'The Pitt', image: '606/1516776', network: 'HBO Max', seasonEpisodes: [15, 15], watched: 30, status: 'completed', rating: 5, showStatus: 'Running', nextSeason: { number: 3, premiereDate: '2027-01-08' } },
    { title: 'FROM', image: '621/1554646', network: 'MGM+', seasonEpisodes: [10, 10, 10, 10], watched: 26, status: 'watching', rating: 5, showStatus: 'Running' },
    { title: 'Severance', image: '548/1371406', network: 'Apple TV+', seasonEpisodes: [9, 10], watched: 19, status: 'completed', rating: 5, showStatus: 'Running', nextSeason: { number: 3, premiereDate: null } },
    { title: 'Better Call Saul', image: '501/1253515', network: 'AMC', seasonEpisodes: [10, 10, 10, 10, 10, 13], watched: 41, status: 'watching', rating: 5, showStatus: 'Ended' },
    { title: 'Pluribus', image: '592/1481086', network: 'Apple TV+', seasonEpisodes: [9], watched: 9, status: 'completed', rating: 4, showStatus: 'Running', nextSeason: { number: 2, premiereDate: '2026-11-14' } },
    { title: 'The Sopranos', image: '4/11341', network: 'HBO', seasonEpisodes: [13, 13, 13, 13, 13, 21], watched: 0, status: 'plan-to-watch', rating: 0, showStatus: 'Ended' },
    { title: 'Kingdom', image: '498/1245252', network: 'Netflix', seasonEpisodes: [6, 6], watched: 12, status: 'completed', rating: 4, showStatus: 'Running', nextSeason: { number: 3, premiereDate: '2026-12-04' } },
    { title: 'One Piece', image: '617/1543011', network: 'Netflix', seasonEpisodes: [8, 8], watched: 8, status: 'on-hold', rating: 3, showStatus: 'Running' },
    { title: 'Breaking Bad', image: '501/1253519', network: 'AMC', seasonEpisodes: [7, 13, 13, 13, 16], watched: 62, status: 'completed', rating: 5, showStatus: 'Ended' },
    { title: 'Devil May Cry', image: '555/1389167', network: 'Netflix', seasonEpisodes: [8, 8], watched: 10, status: 'watching', rating: 0, showStatus: 'Running' },
    { title: 'The Mentalist', image: '0/1239', network: 'CBS', seasonEpisodes: [23, 23, 24, 24, 22, 22, 13], watched: 108, status: 'watching', rating: 0, showStatus: 'Ended' },
    { title: 'Castlevania: Nocturne', image: '470/1175984', network: 'Netflix', seasonEpisodes: [8, 8], watched: 3, status: 'dropped', rating: 2, showStatus: 'Ended' },
    { title: 'Mare of Easttown', image: '301/753981', network: 'HBO', seasonEpisodes: [7], watched: 1, status: 'watching', rating: 0, showStatus: 'Ended' },
    { title: 'Dexter', image: '498/1246067', network: 'Showtime', seasonEpisodes: [12, 12, 12, 12, 12, 12, 12, 12], watched: 96, status: 'completed', rating: 5, showStatus: 'Ended' },
    { title: 'Cyberpunk: Edgerunners', image: '498/1246519', network: 'Netflix', seasonEpisodes: [10], watched: 10, status: 'completed', rating: 5, showStatus: 'Ended' },
    { title: "The Queen's Gambit", image: '510/1275203', network: 'Netflix', seasonEpisodes: [7], watched: 7, status: 'completed', rating: 4, showStatus: 'Ended' },
];

export const MOCK_CARDS = RAW.map((s, i) => ({
    id: `mock-${i + 1}`,
    userSeriesId: `mock-${i + 1}`,
    title: s.title,
    imageUrl: POSTER(s.image),
    network: s.network,
    seasons: s.seasonEpisodes.length,
    seasonEpisodes: s.seasonEpisodes,
    totalEpisodes: s.seasonEpisodes.reduce((a, b) => a + b, 0),
    watchedEpisodes: s.watched,
    status: s.status,
    rating: s.rating,
    showStatus: s.showStatus,
    nextSeason: s.nextSeason || null,
}));

/** Series with an announced season, for the "Returning" stories. */
export const RETURNING_CARDS = MOCK_CARDS.filter((s) => s.nextSeason);
