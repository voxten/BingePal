"use client";

import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where, deleteDoc, doc, updateDoc, setDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import EditSeriesModal from './EditSeriesModal';
import ContinueWatching from './ContinueWatching';
import { recordWatchedEpisode } from '../services/recentWatchedService';
import { migrateUserSeries } from '../services/seriesMigrationService';
import { needsEpisodeCheck, refreshEpisodeCount } from '../services/seriesCatalogService';
import {
    FiFilter,
    FiShare2,
    FiCheck,
    FiCompass,
    FiLayers,
    FiAlertTriangle
} from 'react-icons/fi';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import SearchInput from './ui/SearchInput';
import LayoutSwitcher from './ui/LayoutSwitcher';
import SeriesCard from './series/SeriesCard';
import SeriesPosterCard from './series/SeriesPosterCard';
import SeriesPanel from './series/SeriesPanel';
import SeriesListRow, { SeriesListContainer } from './series/SeriesListRow';
import SeriesFilterDrawer from './series/SeriesFilterDrawer';
import SyncMissingBanner from './series/SyncMissingBanner';
import MigrationBanner from './series/MigrationBanner';
import ActiveFiltersBar from './series/filters/ActiveFiltersBar';
import Button, { IconButton } from './ui/Button';
import EmptyState from './ui/EmptyState';
import AlertBanner from './ui/AlertBanner';
import ConfirmDialog from './ui/ConfirmDialog';
import SortMenu from './ui/SortMenu';
import StatusTabs from './ui/StatusTabs';
import { STATUS_CONFIG } from './ui/StatusBadge';
import { PAGE_PADDING } from './layout/AppShell';
import useMediaQuery from '../hooks/useMediaQuery';
import useWatchHistory from '../hooks/useWatchHistory';
import { nextPosition } from '../services/episodeRules';
import useSeriesFilters, { SORT_OPTIONS } from '../hooks/useSeriesFilters';

// Poster / Wide / List; the choice is remembered in this browser
const LAYOUTS = ['vertical', 'wide', 'list'];
const LAYOUT_STORAGE_KEY = 'bingepal:collection-layout';
const PANEL_CLOSED_KEY = 'bingepal:panel-closed';

// readOnly: show the collection without any editing controls, even to its
// owner (used on the public profile page). Otherwise this is the whole My Collection
// page: it brings its own padding and the episode panel on the right.
export default function SeriesList({ userId, readOnly = false }) {
    const { user } = useAuth();
    const [editingSeries, setEditingSeries] = useState(null);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [openStatusMenuId, setOpenStatusMenuId] = useState(null);
    const [copied, setCopied] = useState(false);
    const [highlightedSeriesId, setHighlightedSeriesId] = useState(null);
    const [cardLayout, setCardLayout] = useState('vertical');

    // Read after mount so the server render and the first client render match
    useEffect(() => {
        try {
            const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
            if (LAYOUTS.includes(saved)) setCardLayout(saved);
        } catch { /* storage blocked: keep the default */ }
    }, []);

    const changeLayout = (value) => {
        setCardLayout(value);
        try {
            localStorage.setItem(LAYOUT_STORAGE_KEY, value);
        } catch { /* storage blocked: the choice lasts until reload */ }
    };

    const [isSyncing, setIsSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState('');
    const [isMigrating, setIsMigrating] = useState(false);
    const [migrationMessage, setMigrationMessage] = useState('');

    const isOwner = !readOnly && user?.uid === userId;

    // 1. Stable memoized query for userSeries
    const userSeriesQuery = useMemo(() => {
        if (!userId) return null;
        return query(collection(db, 'userSeries'), where('userId', '==', userId));
    }, [userId]);
    const [userSeriesSnap, userLoading, userError] = useCollection(userSeriesQuery);

    // 2. Stable memoized query for shared series catalog
    const catalogQuery = useMemo(() => collection(db, 'series'), []);
    const [catalogSnap, catalogLoading, catalogError] = useCollection(catalogQuery);

    const [hasLegacyDocs, setHasLegacyDocs] = useState(false);
    const [legacyDocsList, setLegacyDocsList] = useState([]);

    // Check once if legacy unmigrated data exists when userSeries is empty
    useEffect(() => {
        if (!userId || !isOwner || userLoading) return;
        if ((userSeriesSnap?.docs?.length || 0) === 0) {
            getDocs(query(collection(db, 'series'), where('userId', '==', userId)))
                .then(snap => {
                    if (!snap.empty) {
                        setHasLegacyDocs(true);
                        setLegacyDocsList(snap.docs);
                    } else {
                        setHasLegacyDocs(false);
                        setLegacyDocsList([]);
                    }
                })
                .catch(() => {
                    setHasLegacyDocs(false);
                    setLegacyDocsList([]);
                });
        } else {
            setHasLegacyDocs(false);
            setLegacyDocsList([]);
        }
    }, [userId, isOwner, userLoading, userSeriesSnap]);

    const loading = userLoading || catalogLoading;
    const error = userError || catalogError;

    const allSeries = useMemo(() => {
        if (userSeriesSnap?.docs && userSeriesSnap.docs.length > 0) {
            const catalogMap = new Map();
            if (catalogSnap?.docs) {
                catalogSnap.docs.forEach(docSnap => {
                    const data = docSnap.data();
                    catalogMap.set(docSnap.id, data);
                    if (data.tvmazeId) catalogMap.set(`tv_${data.tvmazeId}`, data);
                    if (data.imdbId) catalogMap.set(`imdb_${data.imdbId}`, data);
                });
            }

            return userSeriesSnap.docs.map(userDoc => {
                const uData = userDoc.data();
                const cData = catalogMap.get(uData.seriesId) || {};

                return {
                    id: userDoc.id,
                    userSeriesId: userDoc.id,
                    seriesId: uData.seriesId,
                    title: cData.title || uData.title || 'Untitled',
                    imageUrl: cData.imageUrl || uData.imageUrl || '',
                    imdbId: cData.imdbId || uData.imdbId || '',
                    tvmazeId: cData.tvmazeId || uData.tvmazeId || '',
                    totalEpisodes: Number(cData.totalEpisodes ?? uData.totalEpisodes) || 0,
                    seasons: Number(cData.seasons ?? uData.seasons) || 1,
                    status: uData.status || 'plan-to-watch',
                    rating: Number(uData.rating) || 0,
                    watchedEpisodes: Number(uData.watchedEpisodes) || 0,
                    watchedEpisodesList: Array.isArray(uData.watchedEpisodesList) ? uData.watchedEpisodesList : [],
                    network: cData.network || uData.network || '',
                    webChannel: cData.webChannel || uData.webChannel || '',
                    streamingService: cData.streamingService || uData.streamingService || '',
                    episodesCheckedAt: Number(cData.episodesCheckedAt ?? uData.episodesCheckedAt) || 0,
                    showStatus: cData.showStatus || uData.showStatus || '',
                    countRule: Number(cData.countRule ?? uData.countRule) || 0,
                    seasonEpisodes: cData.seasonEpisodes || uData.seasonEpisodes || [],
                    nextSeason: (cData.countRule ? cData.nextSeason : uData.nextSeason) || null,
                    reopenedForTotal: Number(uData.reopenedForTotal) || 0,
                    lastWatchedAt: Number(uData.lastWatchedAt) || 0,
                    userId: uData.userId,
                    data: function() { return this; }
                };
            });
        }

        if (legacyDocsList.length > 0) {
            return legacyDocsList.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    userSeriesId: docSnap.id,
                    seriesId: docSnap.id,
                    title: data.title || 'Untitled',
                    imageUrl: data.imageUrl || '',
                    imdbId: data.imdbId || '',
                    tvmazeId: data.tvmazeId || '',
                    totalEpisodes: Number(data.totalEpisodes) || 0,
                    seasons: Number(data.seasons) || 1,
                    status: data.status || 'plan-to-watch',
                    rating: Number(data.rating) || 0,
                    watchedEpisodes: Number(data.watchedEpisodes) || 0,
                    watchedEpisodesList: Array.isArray(data.watchedEpisodesList) ? data.watchedEpisodesList : [],
                    episodesCheckedAt: Number(data.episodesCheckedAt) || 0,
                    showStatus: data.showStatus || '',
                    countRule: Number(data.countRule) || 0,
                    seasonEpisodes: data.seasonEpisodes || [],
                    nextSeason: data.nextSeason || null,
                    reopenedForTotal: Number(data.reopenedForTotal) || 0,
                    lastWatchedAt: Number(data.lastWatchedAt) || 0,
                    userId: data.userId,
                    // Pre-migration doc stored straight in 'series'
                    isLegacy: true,
                    data: function() { return this; }
                };
            });
        }

        return [];
    }, [userSeriesSnap, catalogSnap, legacyDocsList]);

    const isEmptyCollection = !loading && allSeries.length === 0;

    // Background check for newly aired episodes/seasons. Runs one series at a time
    // (TVMaze rate limit) and survives re-renders caused by its own catalog writes.
    const episodeCheckRef = useRef({ running: false, unmounted: false, checked: new Set() });
    useEffect(() => {
        const state = episodeCheckRef.current;
        state.unmounted = false;
        return () => { state.unmounted = true; };
    }, []);

    useEffect(() => {
        const state = episodeCheckRef.current;
        if (!isOwner || loading || state.running) return;

        const queue = allSeries.filter(s => !state.checked.has(s.userSeriesId) && needsEpisodeCheck(s));
        if (queue.length === 0) return;

        state.running = true;
        (async () => {
            for (const item of queue) {
                if (state.unmounted) break;
                state.checked.add(item.userSeriesId);
                await refreshEpisodeCount({
                    seriesId: item.seriesId,
                    userSeriesId: item.userSeriesId,
                    tvmazeId: item.tvmazeId,
                    current: { totalEpisodes: item.totalEpisodes, seasons: item.seasons }
                });
                await new Promise(r => setTimeout(r, 600));
            }
            state.running = false;
        })();
    }, [allSeries, isOwner, loading]);

    // A finished series gets new episodes -> move it back to "watching".
    // reopenedForTotal makes this happen once per episode-count change, so a manual
    // "completed" set afterwards sticks until the next new episodes.
    // Announced episodes and a new season with fewer than 2 aired episodes don't count
    // (see countEpisodes), so they never reopen a series.
    const reopenedRef = useRef(new Set());
    useEffect(() => {
        if (!isOwner || loading) return;
        allSeries.forEach(s => {
            const total = s.totalEpisodes;
            if (total <= 0) return;

            // Undo an automatic reopen that was caused by episodes which no longer count.
            // Only series the app itself reopened for a bigger total are touched.
            if (s.status === 'watching' && s.reopenedForTotal > total && s.watchedEpisodes >= total) {
                const undoKey = `${s.userSeriesId}_undo_${total}`;
                if (reopenedRef.current.has(undoKey)) return;
                reopenedRef.current.add(undoKey);

                const undo = { status: 'completed', reopenedForTotal: 0 };
                updateDoc(doc(db, 'userSeries', s.userSeriesId), undo)
                    .catch(() => updateDoc(doc(db, 'series', s.userSeriesId), undo))
                    .catch(e => console.error('Failed to restore completed status:', e));
                return;
            }

            if (s.status !== 'completed') return;
            if (s.watchedEpisodes <= 0 || s.watchedEpisodes >= total) return;
            if (s.reopenedForTotal === total) return;

            const key = `${s.userSeriesId}_${total}`;
            if (reopenedRef.current.has(key)) return;
            reopenedRef.current.add(key);

            const payload = { status: 'watching', reopenedForTotal: total };
            updateDoc(doc(db, 'userSeries', s.userSeriesId), payload)
                .catch(() => updateDoc(doc(db, 'series', s.userSeriesId), payload))
                .catch(e => console.error('Failed to reopen series:', e));
        });
    }, [allSeries, isOwner, loading]);

    const seriesNeedingSync = useMemo(() => {
        if (!isOwner) return [];
        return allSeries.filter(d => !d.tvmazeId);
    }, [allSeries, isOwner]);

    const handleRunMigration = async () => {
        if (!userId) return;
        setIsMigrating(true);
        setMigrationMessage('');
        try {
            const res = await migrateUserSeries(userId);
            setMigrationMessage(`Migration complete! Successfully migrated ${res.migratedCount} series.`);
            setHasLegacyDocs(false);
            setLegacyDocsList([]);
        } catch (err) {
            console.error('Migration failed:', err);
            setMigrationMessage('Migration failed: ' + err.message);
        } finally {
            setIsMigrating(false);
        }
    };

    const handleAutoSync = async () => {
        if (isSyncing || seriesNeedingSync.length === 0) return;
        setIsSyncing(true);
        setSyncStatus('Searching TVMaze API...');

        try {
            let fixed = 0;
            for (const item of seriesNeedingSync) {
                setSyncStatus(`Searching: ${item.title}...`);
                const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(item.title)}`);
                if (res.ok) {
                    const tvShow = await res.json();
                    const updates = {
                        tvmazeId: tvShow.id.toString(),
                        imdbId: tvShow.externals?.imdb || item.imdbId || '',
                        imageUrl: item.imageUrl || tvShow.image?.original || tvShow.image?.medium || ''
                    };
                    
                    if (item.seriesId) {
                        await updateDoc(doc(db, 'series', item.seriesId), updates).catch(() => {});
                    }
                    await updateDoc(doc(db, 'userSeries', item.id), updates).catch(() => {});
                    fixed++;
                }
                await new Promise(r => setTimeout(r, 250));
            }
            setSyncStatus(`Synced ${fixed} of ${seriesNeedingSync.length} series!`);
            setTimeout(() => setSyncStatus(''), 4000);
        } catch (e) {
            console.error('Sync error:', e);
            setSyncStatus('Error syncing with TVMaze');
        } finally {
            setIsSyncing(false);
        }
    };

    // Search, status tabs, panel filters and sorting
    // On My Collection the status lives in the address (/?status=…), shared with the sidebar
    const router = useRouter();
    const statusParam = useSearchParams().get('status') || '';
    const urlStatus = !readOnly && STATUS_CONFIG[statusParam] ? statusParam : '';
    const filterState = useSeriesFilters(allSeries, { filters: { status: urlStatus } });
    const { filters, set: setFilter, results: processedSeries } = filterState;

    useEffect(() => {
        if (!readOnly) setFilter('status', urlStatus);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [urlStatus, readOnly]);

    const changeStatusFilter = (value) => {
        if (readOnly) setFilter('status', value);
        else router.push(value ? `/?status=${value}` : '/', { scroll: false });
    };

    const resetFilters = () => {
        filterState.resetAll();
        if (!readOnly && urlStatus) router.push('/', { scroll: false });
    };

    // Episode panel. On wide screens it's a column that starts with the last watched series;
    // on smaller ones it opens over the page when a series is clicked.
    const docked = useMediaQuery('(min-width: 1280px)');
    const { recent, loaded: historyLoaded } = useWatchHistory(isOwner ? userId : null, allSeries);
    const [openId, setOpenId] = useState(null);
    const [firstId, setFirstId] = useState(null);
    const [panelClosed, setPanelClosed] = useState(false);

    useEffect(() => {
        try {
            setPanelClosed(localStorage.getItem(PANEL_CLOSED_KEY) === '1');
        } catch { /* storage blocked: start open */ }
    }, []);

    // Picked once, so marking an episode of another series doesn't switch the panel
    useEffect(() => {
        if (firstId || loading || !historyLoaded || allSeries.length === 0) return;
        const pick = recent.find((e) => nextPosition(e.series))?.series
            || allSeries.find((s) => s.status === 'watching')
            || recent[0]?.series
            || allSeries[0];
        setFirstId(pick.id);
    }, [firstId, loading, historyLoaded, allSeries, recent]);

    const rememberPanel = (closed) => {
        setPanelClosed(closed);
        try {
            localStorage.setItem(PANEL_CLOSED_KEY, closed ? '1' : '0');
        } catch { /* storage blocked: the choice lasts until reload */ }
    };

    const openPanel = (id) => {
        setOpenId(id);
        if (docked) rememberPanel(false);
    };

    const closePanel = () => {
        setOpenId(null);
        if (docked) rememberPanel(true);
    };

    const byId = (id) => (id ? allSeries.find((s) => s.id === id) : null);
    const panelSeries = !isOwner
        ? null
        : byId(openId) || (docked && !panelClosed ? byId(firstId) || (firstId && allSeries[0]) : null) || null;

    const handleCopyLink = async () => {
        try {
            const shareUrl = `${window.location.origin}/profile/${userId}`;
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy collection link: ', err);
        }
    };

    // Ask first; the actual delete runs from the ConfirmDialog below
    const handleDelete = (userSeriesId) => {
        if (!isOwner) return;
        const item = allSeries.find(s => s.userSeriesId === userSeriesId);
        if (item) setPendingDelete(item);
    };

    const confirmDelete = async () => {
        const item = pendingDelete;
        if (!item || !isOwner) return;
        try {
            // Legacy docs live in 'series' itself; never touch the shared catalog otherwise
            await deleteDoc(doc(db, item.isLegacy ? 'series' : 'userSeries', item.userSeriesId));
        } catch (e) {
            console.error('Failed to remove series: ', e);
        }
        setPendingDelete(null);
    };

    const handleStatusChange = async (userSeriesId, newStatus) => {
        if (!isOwner) return;
        try {
            await updateDoc(doc(db, 'userSeries', userSeriesId), { status: newStatus });
        } catch {
            try { await updateDoc(doc(db, 'series', userSeriesId), { status: newStatus }); } catch (e) { console.error(e); }
        }
    };

    const handleJumpToSeries = (seriesId) => {
        setHighlightedSeriesId(seriesId);
        const matching = allSeries.find(d => d.id === seriesId || d.userSeriesId === seriesId || d.seriesId === seriesId);
        if (matching) {
            if (filters.query && !matching.title?.toLowerCase().includes(filters.query.toLowerCase().trim())) {
                setFilter('query', '');
            }
            if (filters.status && matching.status !== filters.status) {
                changeStatusFilter('');
            }
        }
        
        setTimeout(() => {
            const element = document.getElementById(`series-card-${seriesId}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 50);

        setTimeout(() => {
            setHighlightedSeriesId(prev => (prev === seriesId ? null : prev));
        }, 2500);
    };

    const handleWatchedEpisodesChange = async (userSeriesId, newCount, seriesData) => {
        if (!isOwner) return;

        let count = parseInt(newCount) || 0;
        if (count < 0) count = 0;
        if (count > seriesData.totalEpisodes) count = seriesData.totalEpisodes;

        let currentList = seriesData.watchedEpisodesList || [];
        if (count === currentList.length) return;

        let newList = [...currentList];

        const nextId = nextPosition(seriesData);
        if (count === currentList.length + 1 && nextId) {
            // "+": the same episode the card and the panel show as next
            newList.push(nextId);
        } else if (count > currentList.length) {
            const episodesToAdd = count - currentList.length;
            let id = 1;
            let added = 0;
            
            while (added < episodesToAdd && id <= seriesData.totalEpisodes) {
                if (!newList.includes(id)) {
                    newList.push(id);
                    added++;
                }
                id++;
            }
        } else {
            const episodesToRemove = currentList.length - count;
            newList.sort((a, b) => a - b);
            newList.splice(newList.length - episodesToRemove, episodesToRemove);
        }

        const updatePayload = { 
            watchedEpisodes: count,
            watchedEpisodesList: newList,
            status: count === seriesData.totalEpisodes && seriesData.totalEpisodes > 0 ? 'completed' : seriesData.status
        };

        try {
            await updateDoc(doc(db, 'userSeries', userSeriesId), updatePayload);
        } catch {
            try { await updateDoc(doc(db, 'series', userSeriesId), updatePayload); } catch (e) { console.error(e); }
        }

        if (count > currentList.length) {
            recordWatchedEpisode({
                userId,
                userSeriesId,
                seriesId: seriesData.seriesId || userSeriesId,
                seriesTitle: seriesData.title,
                imageUrl: seriesData.imageUrl,
                episodeNumber: newList[newList.length - 1],
                tvmazeId: seriesData.tvmazeId,
                totalEpisodes: seriesData.totalEpisodes,
                watchedEpisodes: count
            });
        }
    };

    const handleRatingChange = async (userSeriesId, newRating) => {
        if (!isOwner) return;
        try {
            await updateDoc(doc(db, 'userSeries', userSeriesId), { rating: newRating });
        } catch {
            try { await updateDoc(doc(db, 'series', userSeriesId), { rating: newRating }); } catch (e) { console.error(e); }
        }
    };

    // My Collection brings its own page padding (the panel needs the full height); the profile page has it already
    const padded = (node) => (readOnly ? node : <div className={PAGE_PADDING}>{node}</div>);

    if (loading) return padded(<LoadingSpinner />);

    if (error) {
        return padded(
            <AlertBanner
                tone="danger"
                icon={FiAlertTriangle}
                title="Couldn't load your collection"
                description={error.message}
            />
        );
    }

    if (isEmptyCollection) {
        return padded(
            <EmptyState
                icon={FiLayers}
                title={isOwner ? 'Your collection is empty' : 'Nothing tracked yet'}
                description={isOwner
                    ? 'Find a series in the catalog and add it to start tracking episodes.'
                    : "This collection doesn't have any series yet."}
                className="max-w-3xl mx-auto"
                action={
                    <>
                        {isOwner && (
                            <Button variant="primary" href="/explore" icon={FiCompass}>
                                Explore series
                            </Button>
                        )}
                        {!readOnly && (
                            <Button icon={copied ? FiCheck : FiShare2} onClick={handleCopyLink}>
                                {copied ? 'Link copied' : 'Copy collection link'}
                            </Button>
                        )}
                    </>
                }
            />
        );
    }

    // Props shared by the Poster card, the Wide card and the List row
    const itemProps = (item) => ({
        series: item,
        isOwner,
        isHighlighted: highlightedSeriesId === item.id,
        isSelected: panelSeries?.id === item.id,
        onStatusChange: handleStatusChange,
        onRatingChange: handleRatingChange,
        onWatchedEpisodesChange: handleWatchedEpisodesChange,
        onOpenTracker: (seriesData) => openPanel(seriesData.id),
        onEdit: (seriesData) => setEditingSeries(seriesData),
        onDelete: handleDelete
    });

    let collectionView = null;
    if (processedSeries.length > 0 && cardLayout === 'list') {
        collectionView = (
            <SeriesListContainer>
                {processedSeries.map((item) => <SeriesListRow key={item.id} {...itemProps(item)} />)}
            </SeriesListContainer>
        );
    } else if (processedSeries.length > 0 && cardLayout === 'wide') {
        collectionView = (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-5">
                {processedSeries.map((item) => (
                    <SeriesCard
                        key={item.id}
                        {...itemProps(item)}
                        cardLayout="wide"
                        isOpenStatusMenu={openStatusMenuId === item.id}
                        onToggleStatusMenu={(id) => setOpenStatusMenuId(id)}
                    />
                ))}
            </div>
        );
    } else if (processedSeries.length > 0) {
        collectionView = (
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-6">
                {processedSeries.map((item) => <SeriesPosterCard key={item.id} {...itemProps(item)} />)}
            </div>
        );
    }

    const content = (
        <div className="space-y-6">
            {/* Action Banner for Missing TVMaze/IMDb IDs */}
            {isOwner && (
                <SyncMissingBanner
                    missingCount={seriesNeedingSync.length}
                    isSyncing={isSyncing}
                    syncStatus={syncStatus}
                    onAutoSync={handleAutoSync}
                />
            )}

            {/* Optional Migration Banner if unmigrated legacy docs exist */}
            {hasLegacyDocs && (
                <MigrationBanner
                    isMigrating={isMigrating}
                    onRunMigration={handleRunMigration}
                />
            )}

            {migrationMessage && (
                <AlertBanner
                    tone={migrationMessage.startsWith('Migration failed') ? 'danger' : 'success'}
                    icon={migrationMessage.startsWith('Migration failed') ? FiAlertTriangle : FiCheck}
                    title={migrationMessage}
                />
            )}

            {!readOnly && (
                <div className="flex items-center justify-between gap-3">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                        {filters.status ? STATUS_CONFIG[filters.status].label : 'My Collection'}
                    </h1>
                    <div className="flex items-center gap-2">
                        <LayoutSwitcher cardLayout={cardLayout} setCardLayout={changeLayout} layouts={LAYOUTS} iconOnly />
                        <IconButton
                            icon={copied ? FiCheck : FiShare2}
                            label={copied ? 'Link copied' : 'Copy link to this collection'}
                            variant="secondary"
                            onClick={handleCopyLink}
                        />
                    </div>
                </div>
            )}

            {isOwner && !filters.status && !filters.query && (
                <ContinueWatching
                    userId={userId}
                    recent={recent}
                    selectedId={panelSeries?.id}
                    onOpen={openPanel}
                    onMarkNext={(s) => handleWatchedEpisodesChange(s.id, (s.watchedEpisodes || 0) + 1, s)}
                />
            )}

            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                <SearchInput
                    value={filters.query}
                    onChange={(e) => setFilter('query', e.target.value)}
                    onClear={() => setFilter('query', '')}
                    placeholder={isOwner ? "Search by title" : "Search this collection"}
                />
                <div className="flex flex-wrap gap-2 items-center">
                    {/* On the profile page there is no heading row above */}
                    {readOnly && (
                        <LayoutSwitcher cardLayout={cardLayout} setCardLayout={changeLayout} layouts={LAYOUTS} iconOnly />
                    )}
                    <SortMenu options={SORT_OPTIONS} value={filterState.sort} onChange={filterState.setSort} />
                    <SeriesFilterDrawer state={filterState} />
                </div>
            </div>

            {/* The sidebar has the statuses; phones and other people's profiles get tabs */}
            <StatusTabs
                value={filters.status}
                onChange={changeStatusFilter}
                counts={filterState.statusCounts}
                className={readOnly ? '' : 'md:hidden'}
            />

            <ActiveFiltersBar state={filterState} />

            {/* Collection: Poster grid, Wide cards or List rows */}
            {collectionView}

            {/* Empty Search/Filter State */}
            {processedSeries.length === 0 && (
                <EmptyState
                    icon={FiFilter}
                    title="No series match these filters"
                    description="Try a different search term or clear some filters."
                    action={<Button onClick={resetFilters}>Reset filters</Button>}
                />
            )}

            {/* Modals */}
            <ConfirmDialog
                isOpen={!!pendingDelete}
                title={pendingDelete ? `Remove “${pendingDelete.title}” from your collection?` : ''}
                description="Your progress and rating for this series will be lost."
                confirmLabel="Remove"
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />

            {isOwner && editingSeries && (
                <EditSeriesModal 
                    series={editingSeries} 
                    isOpen={!!editingSeries} 
                    onClose={() => setEditingSeries(null)} 
                    userId={userId} 
                />
            )}

        </div>
    );

    if (readOnly) return content;

    return (
        <div className="flex">
            <div className={`flex-1 min-w-0 ${PAGE_PADDING}`}>
                <div className="max-w-[1500px] mx-auto">{content}</div>
            </div>
            {panelSeries && (
                <SeriesPanel
                    key={panelSeries.id}
                    series={panelSeries}
                    docked={docked}
                    onClose={closePanel}
                    onStatusChange={handleStatusChange}
                    onRatingChange={handleRatingChange}
                    onWatchedEpisodesChange={handleWatchedEpisodesChange}
                    onShowInCollection={(id) => {
                        if (!docked) closePanel();
                        handleJumpToSeries(id);
                    }}
                    onEdit={setEditingSeries}
                    onDelete={handleDelete}
                />
            )}
        </div>
    );
}