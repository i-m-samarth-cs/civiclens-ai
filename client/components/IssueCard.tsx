import { formatDistance } from '@shared/geo';
import { SAFETY_ACCESSIBILITY_COMMUNITIES } from '@shared/constants';
import type { PublicCivicIssue } from '@shared/types';
import {
  MapPin,
  ShieldCheck,
  ThumbsUp,
  Users,
  ChevronRight,
} from 'lucide-react';
import {
  CategoryLabel,
  PriorityBadge,
  StatusBadge,
} from './Badges';

interface IssueCardProps {
  issue: PublicCivicIssue & { distanceMeters?: number };
  onOpen: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
  supportBusy?: boolean;
}

export function IssueCard({
  issue,
  onOpen,
  onToggleSupport,
  supportBusy = false,
}: IssueCardProps) {
  const hasSafetyImpact = issue.affectedCommunities.some((c) =>
    SAFETY_ACCESSIBILITY_COMMUNITIES.includes(c)
  );

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300">
      <div className="flex gap-3 p-3.5 sm:p-4">
        <button
          type="button"
          onClick={() => onOpen(issue.id)}
          className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 focus:outline-none focus:ring-2 focus:ring-civic-500 sm:h-28 sm:w-28"
          aria-label={`View photo for ${issue.title}`}
        >
          <img
            src={issue.primaryImageUrl}
            alt={issue.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <PriorityBadge
              level={issue.priority.level}
              score={issue.priority.score}
              urgentHazard={issue.priorityFactors.urgentHazard}
            />
            <StatusBadge status={issue.status} />
          </div>

          <button
            type="button"
            onClick={() => onOpen(issue.id)}
            className="block w-full text-left focus:outline-none"
          >
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-civic-600 sm:text-base">
              {issue.title}
            </h3>
          </button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate max-w-[190px]">
                {issue.location.addressLabel}
              </span>
            </span>
            {typeof issue.distanceMeters === 'number' && (
              <span className="font-medium text-civic-700">
                {formatDistance(issue.distanceMeters)}
              </span>
            )}
            <span className="text-slate-500">
              <CategoryLabel category={issue.category} />
            </span>
          </div>

          {hasSafetyImpact && (
            <div className="flex items-start gap-1.5 rounded-md bg-civic-50 px-2 py-1 text-xs text-civic-800">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-civic-600" />
              <span className="line-clamp-1">{issue.humanImpactSummary}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3.5 py-2 sm:px-4">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <button
            type="button"
            disabled={supportBusy}
            onClick={() => onToggleSupport(issue.id)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              issue.hasSupported
                ? 'border-civic-500 bg-civic-500 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-civic-500 hover:text-civic-700'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            <span>{issue.hasSupported ? 'Supported' : 'Support'}</span>
            <span className="font-semibold">({issue.supportCount})</span>
          </button>

          {issue.duplicateReportsPrevented > 0 && (
            <span
              className="hidden items-center gap-1 text-xs text-slate-600 sm:inline-flex"
              title="Duplicate complaints prevented by supporting this issue"
            >
              <Users className="h-3.5 w-3.5 text-civic-600" />
              {issue.duplicateReportsPrevented} merged
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(issue.id)}
          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-civic-600 hover:text-civic-700"
        >
          <span>Details</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
