/**
 * HomeShell — the homepage, for every environment.
 * Keeps the homepage's imports out of the critical path.
 *
 * §SHOP-FRONT CLOSURE (2026-12-02) — the previous `environment === 'login'`
 * branch rendered the removed internal Login page; this store is homepage only.
 */
import { useHomepageContent } from '@/data/queries';
import { DEFAULT_HOMEPAGE_CONTENT } from '@/config/homepageContent';
import { Home } from '@/components/marketing/Home';

export default function HomeShell() {
  const homeQuery = useHomepageContent();
  const live = homeQuery.data?.live ?? DEFAULT_HOMEPAGE_CONTENT;
  return <Home content={live} />;
}