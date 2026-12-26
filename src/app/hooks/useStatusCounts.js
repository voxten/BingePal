"use client";

import { useMemo } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * How many of the user's series have each status; '' is the total. Null while loading or empty.
 * Uses the same query as the collection page, so Firestore serves both from one listener.
 */
export default function useStatusCounts(userId) {
    const ref = useMemo(
        () => (userId ? query(collection(db, 'userSeries'), where('userId', '==', userId)) : null),
        [userId]
    );
    const [snap] = useCollection(ref);

    return useMemo(() => {
        // Empty also covers accounts not migrated to userSeries yet: show no numbers instead of zeros
        if (!snap || snap.empty) return null;
        const counts = { '': snap.size };
        snap.docs.forEach((d) => {
            const status = d.data().status || 'plan-to-watch';
            counts[status] = (counts[status] || 0) + 1;
        });
        return counts;
    }, [snap]);
}
