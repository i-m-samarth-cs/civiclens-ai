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
import { useAuth } from '../context/AuthContext';
import { STRINGS } from '../lib/i18n';
import { CategoryLabel, PriorityBadge, StatusBadge } from './Badges';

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
  const { language } = useAuth();
  const c = STRINGS[language].card;

  const hasSafetyImpact = issue.affectedCommunities.some((cm) =>
    SAFETY_ACCESSIBILITY_COMMUNITIES.includes(cm)
  );

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#161D26] dark:hover:border-slate-700">
      <div className="flex gap-3 p-3.5 sm:p-4">
        <button
          type="button"
          onClick={() => onOpen(issue.id)}
          className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 focus:outline-none focus:ring-2 focus:ring-civic-500 dark:border-slate-700 dark:bg-slate-800 sm:h-28 sm:w-28"
          aria-label={issue.title}
        >
          <img
            src={issue.primaryImageUrl}
            alt={issue.title}
            className="h-full w-full object-cover"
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
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-civic-500 dark:text-slate-100 dark:hover:text-blue-400 sm:text-base">
              {issue.title}
            </h3>
          </button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="max-w-[190px] truncate">
                {issue.location.addressLabel}
              </span>
            </span>
            {typeof issue.distanceMeters === 'number' && (
              <span className="font-medium text-civic-600 dark:text-blue-400">
                {formatDistance(issue.distanceMeters)}
              </span>
            )}
            <span className="text-slate-500 dark:text-slate-400">
              <CategoryLabel category={issue.category} />
            </span>
          </div>

          {hasSafetyImpact && (
            <div className="flex items-start gap-1.5 rounded-md bg-civic-50 px-2 py-1 text-xs text-civic-700 dark:bg-civic-800/30 dark:text-civic-200">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-civic-500 dark:text-civic-300" />
              <span className="line-clamp-1">{issue.humanImpactSummary}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/50 sm:px-4">
        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <button
            type="button"
            disabled={supportBusy}
            onClick={() => onToggleSupport(issue.id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              issue.hasSupported
                ? 'border-civic-500 bg-civic-500 text-white dark:border-civic-400 dark:bg-civic-400 dark:text-slate-950'
                : 'border-slate-300 bg-white text-slate-700 hover:border-civic-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            <span>{issue.hasSupported ? c.supported : c.support}</span>
            <span className="font-semibold">({issue.supportCount})</span>
          </button>

          {issue.duplicateReportsPrevented > 0 && (
            <span className="hidden items-center gap-1 text-xs text-slate-600 dark:text-slate-400 sm:inline-flex">
              <Users className="h-3.5 w-3.5 text-civic-500 dark:text-blue-400" />
              {issue.duplicateReportsPrevented} {c.merged}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(issue.id)}
          className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-civic-500 hover:text-civic-600 dark:text-blue-400"
        >
          <span>{c.details}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
