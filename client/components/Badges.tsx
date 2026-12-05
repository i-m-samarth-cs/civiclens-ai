import {
  AFFECTED_COMMUNITY_LABELS,
  CATEGORY_OPTIONS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  VERIFICATION_VERDICT_LABELS,
} from '@shared/constants';
import type {
  AffectedCommunity,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  VerificationVerdict,
} from '@shared/types';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

export function PriorityBadge({
  level,
  score,
  urgentHazard,
}: {
  level: PriorityLevel;
  score?: number;
  urgentHazard?: boolean;
}) {
  const styles: Record<PriorityLevel, string> = {
    low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    moderate: 'bg-amber-50 text-amber-800 border-amber-200',
    high: 'bg-orange-50 text-orange-800 border-orange-200',
    critical: 'bg-red-50 text-red-800 border-red-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${styles[level]}`}
    >
      {urgentHazard && (
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{PRIORITY_LABELS[level]}</span>
      {typeof score === 'number' && (
        <span className="opacity-80">· {score}</span>
      )}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const styles: Record<IssueStatus, string> = {
    reported: 'bg-slate-100 text-slate-700 border-slate-200',
    under_review: 'bg-sky-50 text-sky-800 border-sky-200',
    assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    in_progress: 'bg-amber-50 text-amber-800 border-amber-200',
    repair_submitted: 'bg-teal-50 text-teal-800 border-teal-200',
    resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function CategoryLabel({ category }: { category: IssueCategory }) {
  const found = CATEGORY_OPTIONS.find((c) => c.value === category);
  return <span>{found ? found.label : category}</span>;
}

export function AffectedCommunityChip({
  community,
}: {
  community: AffectedCommunity;
}) {
  const isInclusivePriority =
    community === 'women' ||
    community === 'senior_citizens' ||
    community === 'persons_with_disabilities';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${
        isInclusivePriority
          ? 'border-civic-200 bg-civic-50 text-civic-700 font-medium'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      {isInclusivePriority && (
        <ShieldCheck className="h-3 w-3 shrink-0 text-civic-600" aria-hidden="true" />
      )}
      {AFFECTED_COMMUNITY_LABELS[community]}
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: VerificationVerdict }) {
  const styles: Record<VerificationVerdict, string> = {
    appears_resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    appears_partially_resolved: 'bg-amber-50 text-amber-800 border-amber-200',
    appears_unresolved: 'bg-red-50 text-red-800 border-red-200',
    unable_to_verify: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${styles[verdict]}`}
    >
      {VERIFICATION_VERDICT_LABELS[verdict]}
    </span>
  );
}
