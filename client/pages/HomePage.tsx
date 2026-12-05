import { PUNE_DEFAULT_COORDS, UI_TRANSLATIONS } from '@shared/constants';
import { haversineDistanceMeters } from '@shared/geo';
import type { DashboardStats, PublicCivicIssue } from '@shared/types';
import {
  Camera,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { IssueCard } from '../components/IssueCard';

interface HomePageProps {
  issues: PublicCivicIssue[];
  stats: DashboardStats | null;
  userLocation: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  onNavigateTab: (tab: 'home' | 'explore' | 'report' | 'my-issues') => void;
  onOpenIssue: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
}

export function HomePage({
  issues,
  stats,
  userLocation,
  onRequestLocation,
  onNavigateTab,
  onOpenIssue,
  onToggleSupport,
}: HomePageProps) {
  const { language } = useAuth();
  const t = UI_TRANSLATIONS[language];

  const refCoords = userLocation || PUNE_DEFAULT_COORDS;
  const activeIssues = issues.filter((i) => i.status !== 'resolved');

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
    <div className="space-y-6">
      {/* Primary Citizen Utility Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
              CivicLens AI
            </h1>
            <p className="text-sm text-slate-600">{t.tagline}</p>
            <p className="text-xs text-slate-500">
              Photograph civic hazards, support existing nearby reports instead of duplicating, and verify repairs together.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('report')}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-civic-500 px-5 py-3 text-sm font-semibold text-white hover:bg-civic-600 focus:outline-none focus:ring-2 focus:ring-civic-500 focus:ring-offset-2"
          >
            <Camera className="h-5 w-5" />
            <span>{t.reportIssue}</span>
          </button>
        </div>
      </section>

      {/* Real Database-Derived Community Stats */}
      <section aria-label="Community statistics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Active Issues</span>
              <MapPin className="h-4 w-4 text-civic-600" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">
              {stats ? stats.activeIssues : activeIssues.length}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Duplicates Prevented</span>
              <Users className="h-4 w-4 text-civic-600" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">
              {stats ? stats.duplicatesPrevented : 0}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Resolved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">
              {stats ? stats.resolvedIssues : 0}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Safety &amp; Access</span>
              <ShieldCheck className="h-4 w-4 text-civic-600" />
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">
              {stats ? stats.inclusiveSafetyIssues : 0}
            </div>
          </div>
        </div>
      </section>

      {activeIssues.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            No active civic complaints in the database yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Use the Report tab to submit the first photograph-verified infrastructure issue.
          </p>
        </section>
      ) : (
        <>
          {/* Nearby Issues */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {t.nearbyIssues}
                </h2>
                <p className="text-xs text-slate-500">
                  {userLocation
                    ? 'Sorted by distance from your GPS location.'
                    : 'Enable GPS to sort by distance from your current location.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!userLocation && (
                  <button
                    type="button"
                    onClick={onRequestLocation}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Navigation className="h-3.5 w-3.5 text-civic-600" />
                    Use My GPS
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateTab('explore')}
                  className="text-xs font-semibold text-civic-600 hover:underline"
                >
                  Open Map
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
                <h2 className="text-base font-semibold text-slate-900">
                  {t.priorityIssues}
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked by CivicPulse using severity, public safety risk, vulnerable impact, and community support.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('explore')}
                className="text-xs font-semibold text-civic-600 hover:underline"
              >
                View All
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
    </div>
  );
}
