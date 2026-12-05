import { PUNE_DEFAULT_COORDS } from '@shared/constants';
import { haversineDistanceMeters } from '@shared/geo';
import type { DashboardStats, PublicCivicIssue } from '@shared/types';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STRINGS } from '../lib/i18n';
import { IssueCard } from '../components/IssueCard';
import { CivicHeroBanner } from '@/components/ui/civic-hero-banner';

interface HomePageProps {
  issues: PublicCivicIssue[];
  stats: DashboardStats | null;
  userLocation: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  onNavigateTab: (
    tab: 'home' | 'explore' | 'report' | 'my-issues' | 'profile'
  ) => void;
  onExploreWithFilter: (preset: 'safety' | 'accessibility') => void;
  onOpenIssue: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
}

export function HomePage({
  issues,
  stats,
  userLocation,
  onRequestLocation,
  onNavigateTab,
  onExploreWithFilter,
  onOpenIssue,
  onToggleSupport,
}: HomePageProps) {
  const { language } = useAuth();
  const h = STRINGS[language].home;

  const refCoords = userLocation || PUNE_DEFAULT_COORDS;
  const activeIssues = issues.filter((i) => i.status !== 'resolved');
  const resolvedIssues = issues
    .filter((i) => i.status === 'resolved')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 2);

  const priorityIssues = [...activeIssues]
    .sort((a, b) => b.priority.score - a.priority.score)
    .slice(0, 4);

  const nearbyIssues = [...activeIssues]
    .map((iss) => ({
      ...iss,
      distanceMeters: haversineDistanceMeters(
        refCoords.lat,
        refCoords.lng,
        iss.location.lat,
        iss.location.lng
      ),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Primary Citizen Hero */}
      <CivicHeroBanner
        onReportClick={() => onNavigateTab('report')}
        onExploreClick={() => onNavigateTab('explore')}
      />

      {/* Quick CivicShield Inclusive Safety Shortcuts (Zero Dropdowns) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onExploreWithFilter('safety')}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:border-civic-500 dark:border-slate-800 dark:bg-[#161D26] dark:text-slate-100"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-civic-500 dark:text-civic-300" />
          <span>{h.safetyShortcut}</span>
        </button>

        <button
          type="button"
          onClick={() => onExploreWithFilter('accessibility')}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:border-civic-500 dark:border-slate-800 dark:bg-[#161D26] dark:text-slate-100"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-tealaccent-600 dark:text-teal-400" />
          <span>{h.accessShortcut}</span>
        </button>
      </div>

      {/* Real Database-Derived Community Stats */}
      <section aria-label="Community statistics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161D26]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{h.activeIssues}</span>
              <MapPin className="h-4 w-4 text-civic-500 dark:text-civic-300" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {stats ? stats.activeIssues : activeIssues.length}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161D26]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{h.duplicatesPrevented}</span>
              <Users className="h-4 w-4 text-tealaccent-600 dark:text-teal-400" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {stats ? stats.duplicatesPrevented : 0}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161D26]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{h.resolved}</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {stats ? stats.resolvedIssues : 0}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161D26]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{h.safetyAccess}</span>
              <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {stats ? stats.inclusiveSafetyIssues : 0}
            </div>
          </div>
        </div>
      </section>

      {activeIssues.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {h.emptyTitle}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {h.emptySubtitle}
          </p>
        </section>
      ) : (
        <>
          {/* Nearby Issues */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {h.nearbyTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {userLocation ? h.nearbyGpsSub : h.nearbyNoGpsSub}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!userLocation && (
                  <button
                    type="button"
                    onClick={onRequestLocation}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Navigation className="h-3.5 w-3.5 text-civic-500 dark:text-blue-400" />
                    {h.useGps}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateTab('explore')}
                  className="text-xs font-semibold text-civic-500 hover:underline dark:text-civic-300"
                >
                  {h.openMap}
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {nearbyIssues.map((iss) => (
                <IssueCard
                  key={iss.id}
                  issue={iss}
                  onOpen={onOpenIssue}
                  onToggleSupport={onToggleSupport}
                />
              ))}
            </div>
          </section>

          {/* Priority Inspection Issues */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {h.priorityTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {h.prioritySub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('explore')}
                className="text-xs font-semibold text-civic-500 hover:underline dark:text-civic-300"
              >
                {h.viewAll}
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {priorityIssues.map((iss) => (
                <IssueCard
                  key={iss.id}
                  issue={iss}
                  onOpen={onOpenIssue}
                  onToggleSupport={onToggleSupport}
                />
              ))}
            </div>
          </section>
        </>
      )}

      {resolvedIssues.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {h.recentlyResolved}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {resolvedIssues.map((iss) => (
              <IssueCard
                key={iss.id}
                issue={iss}
                onOpen={onOpenIssue}
                onToggleSupport={onToggleSupport}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
