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

// Unlisted preview page for Kiran, at /?studio. Loaded only when asked for.
const Studio = lazy(() => import('@/features/share/Studio'));
const isStudio = new URLSearchParams(window.location.search).has('studio');
// The lights-out game is its own chunk, so the rest of the page doesn't wait for it.
const LightsOutSection = lazy(() => import('@/features/lightsOut/LightsOutSection'));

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
              ) : (
                <>
                  <NextRaceSection />
                  {/* The playlist gets the shared scroll reveal and nothing more */}
                  <Reveal>
                    <PlaylistSection />
                  </Reveal>
                  <ScheduleSection />
                  <HowToWatchSection />
                  <StandingsSection />
                  <Reveal>
                    <Suspense fallback={null}>
                      <LightsOutSection />
                    </Suspense>
                  </Reveal>
                </>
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
