import { lazy, Suspense } from 'react';
import { AppProvider } from '@/context/GlobalStateContext';
import { useCanonicalQuerySync } from '@/data/queries';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { LoadingState } from '@/components/ui';
import { RouteMetadata } from '@/components/shared/RouteMetadata';

const HomeShell = lazy(() => import('@/components/layout/HomeShell'));

/* §SHOP-FRONT CLOSURE (2026-12-02, owner instruction) — this store is the
   HOMEPAGE ONLY. The legacy platform framework (the internal Login page and
   the Brand/Admin shells) was removed with absence guards; every route renders
   the homepage, and the platform lives in BitFlexFinTech/mercenta-frontend-v1.
   Previous versions of this file lazy-mounted BrandShell/AdminShell branches. */

const FALLBACK = (
  <div className="flex items-center justify-center min-h-screen bg-surface">
    {/* §Wave 3 Part 5 — the app root's loading state is the canonical owner too. */}
    <LoadingState className="w-full max-w-md" rows={3} label="Loading Mercenta…" />
  </div>
);

function AppContent() {
  /**
   * §CANONICAL CHANGE PROPAGATION — the ONE subscriber that keeps every React
   * Query read of canonical state in step with the domain, so projections built
   * on it reflect a domain change without a reload.
   */
  useCanonicalQuerySync();

  return (
    <>
      {/* §SEO FOUNDATION — the ONE writer of the document's route metadata. */}
      <RouteMetadata />
      <Suspense fallback={FALLBACK}><HomeShell /></Suspense>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary sectionLabel="App root">
      <AppProvider><AppContent /></AppProvider>
    </ErrorBoundary>
  );
}

export default App;