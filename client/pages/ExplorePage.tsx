import { useMemo, useState } from 'react';
import {
  CATEGORY_OPTIONS,
  PUNE_DEFAULT_COORDS,
  SAFETY_ACCESSIBILITY_COMMUNITIES,
  STATUS_LABELS,
  STATUS_ORDER,
} from '@shared/constants';
import { haversineDistanceMeters } from '@shared/geo';
import type {
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  PublicCivicIssue,
} from '@shared/types';
import {
  AlertTriangle,
  List,
  Map as MapIcon,
  Navigation,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { IssueCard } from '../components/IssueCard';
import { LeafletMap } from '../components/LeafletMap';

interface ExplorePageProps {
  issues: PublicCivicIssue[];
  userLocation: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  onOpenIssue: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
}

export function ExplorePage({
  issues,
  userLocation,
  onRequestLocation,
  onOpenIssue,
  onToggleSupport,
}: ExplorePageProps) {
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<IssueCategory | 'all'>('all');
  const [status, setStatus] = useState<IssueStatus | 'all' | 'active'>('all');
  const [priority, setPriority] = useState<PriorityLevel | 'all'>('all');
  const [safetyOnly, setSafetyOnly] = useState(false);
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'priority' | 'distance' | 'support' | 'recent'>('priority');

  const refCoords = userLocation || PUNE_DEFAULT_COORDS;

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = issues
      .filter((iss) => {
        if (category !== 'all' && iss.category !== category) return false;
        if (status === 'active' && iss.status === 'resolved') return false;
        if (status !== 'all' && status !== 'active' && iss.status !== status) {
          return false;
        }
        if (priority !== 'all' && iss.priority.level !== priority) return false;
        if (urgentOnly && !iss.priorityFactors.urgentHazard) return false;
        if (safetyOnly) {
          const hasSafety =
            iss.affectedCommunities.some((c) =>
              SAFETY_ACCESSIBILITY_COMMUNITIES.includes(c)
            ) ||
            iss.category === 'streetlights_lighting' ||
            iss.category === 'footpaths_walkways' ||
            iss.category === 'safety_hazards' ||
            iss.priorityFactors.publicSafetyRiskScore >= 60;
          if (!hasSafety) return false;
        }
        if (accessibilityOnly) {
          const hasAccess =
            iss.affectedCommunities.includes('persons_with_disabilities') ||
            iss.affectedCommunities.includes('senior_citizens') ||
            iss.category === 'accessibility_barriers' ||
            iss.category === 'footpaths_walkways' ||
            iss.category === 'public_transport';
          if (!hasAccess) return false;
        }
        if (q) {
          const hay = [
            iss.title,
            iss.description,
            iss.location.addressLabel,
            iss.department,
            iss.humanImpactSummary,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((iss) => ({
        ...iss,
        distanceMeters: haversineDistanceMeters(
          refCoords.lat,
          refCoords.lng,
          iss.location.lat,
          iss.location.lng
        ),
      }));

    list.sort((a, b) => {
      if (sortBy === 'distance') return a.distanceMeters - b.distanceMeters;
      if (sortBy === 'support') {
        return b.supportCount - a.supportCount || b.priority.score - a.priority.score;
      }
      if (sortBy === 'recent') {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      return b.priority.score - a.priority.score || b.supportCount - a.supportCount;
    });

    return list;
  }, [
    issues,
    search,
    category,
    status,
    priority,
    safetyOnly,
    accessibilityOnly,
    urgentOnly,
    sortBy,
    refCoords.lat,
    refCoords.lng,
  ]);

  return (
    <div className="space-y-4">
      {/* Search and View Controls */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search street, landmark, issue, or department..."
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-civic-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            {!userLocation && (
              <button
                type="button"
                onClick={onRequestLocation}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Navigation className="h-4 w-4 text-civic-600" />
                Locate Me
              </button>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'split'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Both
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'map'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Select Filters */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as IssueCategory | 'all')}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as IssueStatus | 'all' | 'active')
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active (Unresolved)</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel | 'all')}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical Inspection</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Sort complaints"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'priority' | 'distance' | 'support' | 'recent'
              )
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="priority">Sort: Highest Priority</option>
            <option value="distance">Sort: Nearest First</option>
            <option value="support">Sort: Most Supported</option>
            <option value="recent">Sort: Most Recent</option>
          </select>
        </div>

        {/* CivicShield Safety & Accessibility Quick Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSafetyOnly((v) => !v)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
              safetyOnly
                ? 'border-civic-500 bg-civic-500 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Safety &amp; Night Lighting
          </button>

          <button
            type="button"
            onClick={() => setAccessibilityOnly((v) => !v)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
              accessibilityOnly
                ? 'border-civic-500 bg-civic-500 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Accessibility &amp; Senior Safety
          </button>

          <button
            type="button"
            onClick={() => setUrgentOnly((v) => !v)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
              urgentOnly
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Urgent Hazards
          </button>

          <span className="ml-auto text-xs text-slate-500">
            {filteredIssues.length} complaint
            {filteredIssues.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Interactive Map */}
      {viewMode !== 'list' && (
        <div className="space-y-1.5">
          <LeafletMap
            issues={filteredIssues}
            center={userLocation || PUNE_DEFAULT_COORDS}
            userLocation={userLocation}
            zoom={13}
            heightClass={viewMode === 'map' ? 'h-[60vh]' : 'h-72 sm:h-80'}
            onSelectIssue={onOpenIssue}
          />
          <div className="flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-700" /> Critical
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-700" /> High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-700" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-civic-500" /> Low
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" /> Resolved
            </span>
          </div>
        </div>
      )}

      {/* Feed List */}
      {viewMode !== 'map' && (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredIssues.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No civic complaints match the current filters.
            </div>
          ) : (
            filteredIssues.map((iss) => (
              <IssueCard
                key={iss.id}
                issue={iss}
                onOpen={onOpenIssue}
                onToggleSupport={onToggleSupport}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
