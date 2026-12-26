"use client";

import { useAuth } from './context/AuthContext';
import SeriesList from './components/SeriesList';
import SignedOutHome from './components/SignedOutHome';
import AppShell from './components/layout/AppShell';
import LoadingSpinner from './components/LoadingSpinner';

export default function HomePage() {
    const { user, loading } = useAuth();

    return (
        <AppShell activeTab="collection" flush>
            {loading ? <LoadingSpinner /> : user ? <SeriesList userId={user.uid} /> : <SignedOutHome />}
        </AppShell>
    );
}
