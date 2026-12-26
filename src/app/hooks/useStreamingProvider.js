"use client";

import { useEffect, useState } from 'react';
import { fetchTVMazeShowDetails } from '../services/bingeStatsService';

const storedProvider = (data) =>
    data.webChannel?.name || data.network?.name || data.streamingService || data.network || data.webChannel || null;

/**
 * Streaming provider name for a series. Uses the stored network/webChannel when present,
 * otherwise asks TVMaze once (the details request is cached in memory).
 */
export default function useStreamingProvider(data) {
    const [providerName, setProviderName] = useState(() => storedProvider(data));

    useEffect(() => {
        if (providerName || !data.tvmazeId) return;
        let isMounted = true;
        fetchTVMazeShowDetails(data.tvmazeId).then((details) => {
            if (!isMounted || !details) return;
            const prov = details.webChannel?.name || details.network?.name;
            if (prov) setProviderName(prov);
        });
        return () => {
            isMounted = false;
        };
    }, [data.tvmazeId, providerName]);

    return providerName;
}
