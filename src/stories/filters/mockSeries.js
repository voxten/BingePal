// Made-up series for the filter prototypes. rating 0 = not rated yet.
// nextSeason = an announced season that doesn't count yet ("Returning").
export const MOCK_SERIES = [
    { id: 1, title: 'Northern Lights', status: 'watching', seasons: 4, totalEpisodes: 40, watchedEpisodes: 27, rating: 5 },
    { id: 2, title: 'The Glass Harbor', status: 'completed', seasons: 2, totalEpisodes: 16, watchedEpisodes: 16, rating: 4, showStatus: 'Running', nextSeason: { number: 3, premiereDate: '2027-02-14' } },
    { id: 3, title: 'Static Hearts', status: 'plan-to-watch', seasons: 1, totalEpisodes: 8, watchedEpisodes: 0, rating: 0 },
    { id: 4, title: 'Iron Orchard', status: 'dropped', seasons: 3, totalEpisodes: 30, watchedEpisodes: 6, rating: 2 },
    { id: 5, title: 'Midnight Ledger', status: 'watching', seasons: 2, totalEpisodes: 20, watchedEpisodes: 11, rating: 4 },
    { id: 6, title: 'Saltwater Saints', status: 'on-hold', seasons: 5, totalEpisodes: 62, watchedEpisodes: 34, rating: 3 },
    { id: 7, title: 'Paper Kingdoms', status: 'completed', seasons: 6, totalEpisodes: 72, watchedEpisodes: 72, rating: 5, showStatus: 'Ended' },
    { id: 8, title: 'Low Tide', status: 'plan-to-watch', seasons: 1, totalEpisodes: 6, watchedEpisodes: 0, rating: 0 },
    { id: 9, title: 'The Cartographers', status: 'watching', seasons: 3, totalEpisodes: 28, watchedEpisodes: 3, rating: 0 },
    { id: 10, title: 'Ember & Ash', status: 'completed', seasons: 1, totalEpisodes: 10, watchedEpisodes: 10, rating: 3, showStatus: 'Running', nextSeason: { number: 2, premiereDate: null } },
    { id: 11, title: 'Quiet Satellites', status: 'plan-to-watch', seasons: 2, totalEpisodes: 18, watchedEpisodes: 0, rating: 0 },
    { id: 12, title: 'Lantern Street', status: 'on-hold', seasons: 9, totalEpisodes: 180, watchedEpisodes: 88, rating: 4 },
    { id: 13, title: 'Hollow Crown Inn', status: 'dropped', seasons: 2, totalEpisodes: 24, watchedEpisodes: 4, rating: 1 },
    { id: 14, title: 'Copperline', status: 'watching', seasons: 1, totalEpisodes: 9, watchedEpisodes: 8, rating: 5 },
    { id: 15, title: 'After the Flood', status: 'completed', seasons: 3, totalEpisodes: 26, watchedEpisodes: 26, rating: 4, showStatus: 'Ended' },
    { id: 16, title: 'Signal Fires', status: 'plan-to-watch', seasons: 4, totalEpisodes: 44, watchedEpisodes: 0, rating: 0 },
];
