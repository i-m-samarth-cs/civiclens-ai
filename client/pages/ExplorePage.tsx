import { useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_OPTIONS,
  PUNE_DEFAULT_COORDS,
  SAFETY_ACCESSIBILITY_COMMUNITIES,
} from '@shared/constants';
import { haversineDistanceMeters } from '@shared/geo';
import type { IssueCategory, PublicCivicIssue } from '@shared/types';
import {
  AlertTriangle,
  List,
  Map as MapIcon,
  Navigation,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STRINGS } from '../lib/i18n';
import { IssueCard } from '../components/IssueCard';
import { LeafletMap } from '../components/LeafletMap';

interface ExplorePageProps {
  issues: PublicCivicIssue[];
  userLocation: { lat: number; lng: number } | null;
  presetFilter?: 'safety' | 'accessibility' | null;
  onPresetConsumed?: () => void;
  onRequestLocation: () => void;
  onOpenIssue: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
}

type QuickFilter = 'all' | 'active' | 'urgent' | 'safety' | 'accessibility' | 'resolved';

export function ExplorePage({
  issues,
  userLocation,
  presetFilter = null,
  onPresetConsumed,
  onRequestLocation,
  onOpenIssue,
  onToggleSupport,
}: ExplorePageProps) {
  const { language } = useAuth();
  const s = STRINGS[language];
  const ex = s.explore;

  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [category, setCategory] = useState<IssueCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<
    'priority' | 'distance' | 'support' | 'recent'
  >('priority');

  useEffect(() => {
    if (!presetFilter) return;
    setQuickFilter(presetFilter);
    onPresetConsumed?.();
  }, [presetFilter, onPresetConsumed]);

  const refCoords = userLocation || PUNE_DEFAULT_COORDS;

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = issues
      .filter((iss) => {
        if (category !== 'all' && iss.category !== category) return false;
        if (quickFilter === 'active' && iss.status === 'resolved') return false;
        if (quickFilter === 'resolved' && iss.status !== 'resolved') return false;
        if (quickFilter === 'urgent' && !iss.priorityFactors.urgentHazard) {
          return false;
        }
        if (quickFilter === 'safety') {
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
        if (quickFilter === 'accessibility') {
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
        return (
          b.supportCount - a.supportCount || b.priority.score - a.priority.score
        );
      }
      if (sortBy === 'recent') {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      return (
        b.priority.score - a.priority.score || b.supportCount - a.supportCount
      );
    });

    return list;
  }, [
    issues,
    search,
    category,
    quickFilter,
    sortBy,
    refCoords.lat,
    refCoords.lng,
  ]);

  return (
    <div className="space-y-4">
      {/* Search, View Toggle & Simple Tappable Chips */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161D26] sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ex.searchPlaceholder}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            {!userLocation && (
              <button
                type="button"
                onClick={onRequestLocation}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Navigation className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                {ex.locateMe}
              </button>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'split'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {ex.both}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'map'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                {ex.map}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                {ex.list}
              </button>
            </div>
          </div>
        </div>

        {/* Simple Tappable Status / Safety Pills (No Dropdown Clutter) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: ex.all },
              { id: 'active', label: ex.active },
              {
                id: 'urgent',
                label: ex.urgent,
                icon: <AlertTriangle className="h-3.5 w-3.5" />,
              },
              {
                id: 'safety',
                label: ex.safety,
                icon: <ShieldCheck className="h-3.5 w-3.5" />,
              },
              {
                id: 'accessibility',
                label: ex.accessibility,
                icon: <ShieldCheck className="h-3.5 w-3.5" />,
              },
              { id: 'resolved', label: ex.legendResolved },
            ] as Array<{
              id: QuickFilter;
              label: string;
              icon?: React.ReactNode;
            }>
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setQuickFilter(chip.id)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                quickFilter === chip.id
                  ? chip.id === 'urgent'
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-civic-500 bg-civic-500 text-white dark:border-civic-400 dark:bg-civic-400 dark:text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {chip.icon}
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        {/* Category Pills Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 text-xs font-medium ${
              category === 'all'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {ex.allCategories}
          </button>
          {CATEGORY_OPTIONS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 text-xs font-medium ${
                category === c.value
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {s.categories[c.value]}
            </button>
          ))}
        </div>

        {/* Sort Pills & Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {ex.sortBy}:
            </span>
            {(
              [
                { id: 'priority', label: ex.sortPriority },
                { id: 'distance', label: ex.sortDistance },
                { id: 'support', label: ex.sortSupport },
                { id: 'recent', label: ex.sortRecent },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  sortBy === opt.id
                    ? 'bg-blue-50 text-civic-600 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {filteredIssues.length} {ex.complaintsCount}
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
          <div className="flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-700" />{' '}
              {ex.legendCritical}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-700" />{' '}
              {ex.legendHigh}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-700" />{' '}
              {ex.legendModerate}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-civic-500" />{' '}
              {ex.legendLow}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />{' '}
              {ex.legendResolved}
            </span>
          </div>
        </div>
      )}

      {/* Feed List */}
      {viewMode !== 'map' && (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredIssues.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {ex.noMatches}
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
