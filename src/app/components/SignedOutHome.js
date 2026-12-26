"use client";

import { useMemo } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, limit, query } from 'firebase/firestore';
import { FiCompass, FiLogIn } from 'react-icons/fi';
import Button from './ui/Button';
import Poster from './ui/Poster';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

/** Home page before signing in: what the app does, next to posters from the shared catalog. */
export default function SignedOutHome() {
    const { login } = useAuth();
    const ref = useMemo(() => query(collection(db, 'series'), limit(60)), []);
    const [snap] = useCollection(ref);

    // One poster per title; the catalog can hold the same show twice
    const posters = useMemo(() => {
        const seen = new Set();
        return (snap?.docs || [])
            .map((d) => d.data())
            .filter(({ title, imageUrl }) => {
                if (!imageUrl || seen.has(title)) return false;
                seen.add(title);
                return true;
            })
            .slice(0, 20);
    }, [snap]);

    return (
        <div className="lg:flex lg:h-dvh">
            <div className="lg:w-[440px] shrink-0 flex flex-col justify-center px-6 sm:px-10 py-12">
                <h1 className="font-display text-4xl sm:text-5xl leading-[1.05] font-bold text-balance text-slate-900 dark:text-white">
                    Keep track of every episode
                </h1>
                <p className="mt-4 text-lg text-slate-500 dark:text-slate-400 text-pretty">
                    Log what you&apos;ve watched, rate your series and see when new episodes air.
                </p>
                <div className="mt-8 flex flex-wrap gap-2">
                    <Button variant="primary" icon={FiLogIn} onClick={login}>Sign in with Google</Button>
                    <Button icon={FiCompass} href="/explore">Browse catalog</Button>
                </div>
            </div>

            <div aria-hidden="true" className="flex-1 min-w-0 overflow-hidden px-4 pb-4 lg:p-4">
                <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-3">
                    {(posters.length > 0 ? posters : Array(20).fill(null)).map((p, i) => (
                        <div key={p?.title || i} className="aspect-[2/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900">
                            {p && <Poster src={p.imageUrl} alt="" className="w-full h-full" />}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
