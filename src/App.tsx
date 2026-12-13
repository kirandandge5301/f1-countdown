import { lazy, Suspense } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { TimezoneProvider } from '@/context/TimezoneContext';
import { DataProvider } from '@/context/DataContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Reveal from '@/components/Reveal';
import NextRaceSection from '@/sections/NextRaceSection';
import PlaylistSection from '@/features/playlist/PlaylistSection';
import ScheduleSection from '@/sections/ScheduleSection';
import HowToWatchSection from '@/sections/HowToWatchSection';
import StandingsSection from '@/sections/StandingsSection';
import { useLandOnHash } from '@/hooks/useLandOnHash';
import { pageFor, movedAddress } from '@/lib/routes';

// Unlisted preview page for Kiran, at /?studio. Loaded only when asked for.
const Studio = lazy(() => import('@/features/share/Studio'));
const isStudio = new URLSearchParams(window.location.search).has('studio');
// The lights-out game and the store are pages of their own, each loaded only when opened.
const GamePage = lazy(() => import('@/features/lightsOut/GamePage'));
const StorePage = lazy(() => import('@/features/store/StorePage'));
const PrivacyPage = lazy(() => import('@/features/privacy/PrivacyPage'));

// Old share links (/#lights-out) open the game's own page, without a reload
const moved = movedAddress(window.location.pathname, window.location.hash);
if (moved) window.history.replaceState(null, '', moved);
const page = pageFor();

/** The home page: every section, in order. */
function Home() {
  // A link like /#standings lands on its section once the page has filled in
  useLandOnHash();
  return (
    <>
      <NextRaceSection />
      {/* The playlist gets the shared scroll reveal and nothing more */}
      <Reveal>
        <PlaylistSection />
      </Reveal>
      <ScheduleSection />
      <HowToWatchSection />
      <StandingsSection />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <TimezoneProvider>
        <DataProvider>
          <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-300">
            <Header />
            <main>
              {isStudio ? (
                <Suspense fallback={null}>
                  <Studio />
                </Suspense>
              ) : page === 'store' ? (
                <Suspense fallback={null}>
                  <StorePage />
                </Suspense>
              ) : page === 'game' ? (
                <Suspense fallback={null}>
                  <GamePage />
                </Suspense>
              ) : page === 'privacy' ? (
                <Suspense fallback={null}>
                  <PrivacyPage />
                </Suspense>
              ) : (
                <Home />
              )}
            </main>
            <Footer />
          </div>
        </DataProvider>
      </TimezoneProvider>
    </ThemeProvider>
  );
}

export default App;
