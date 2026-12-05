import type {
  AffectedCommunity,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  VerificationVerdict,
} from '@shared/types';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STRINGS } from '../lib/i18n';

export function PriorityBadge({
  level,
  score,
  urgentHazard,
}: {
  level: PriorityLevel;
  score?: number;
  urgentHazard?: boolean;
}) {
  const { language } = useAuth();
  const s = STRINGS[language];

  const styles: Record<PriorityLevel, string> = {
    low: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    moderate:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    high: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    critical:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${styles[level]}`}
    >
      {urgentHazard && (
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{s.priorities[level]}</span>
      {typeof score === 'number' && (
        <span className="opacity-80">· {score}</span>
      )}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const { language } = useAuth();
  const s = STRINGS[language];

  const styles: Record<IssueStatus, string> = {
    reported:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    under_review:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    assigned:
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    in_progress:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    repair_submitted:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    resolved:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {s.statuses[status]}
    </span>
  );
}

export function CategoryLabel({ category }: { category: IssueCategory }) {
  const { language } = useAuth();
  const s = STRINGS[language];
  return <span>{s.categories[category] || category}</span>;
}

export function AffectedCommunityChip({
  community,
}: {
  community: AffectedCommunity;
}) {
  const { language } = useAuth();
  const s = STRINGS[language];
  const isInclusivePriority =
    community === 'women' ||
    community === 'senior_citizens' ||
    community === 'persons_with_disabilities';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${
        isInclusivePriority
          ? 'border-civic-200 bg-civic-50 font-medium text-civic-700 dark:border-civic-700 dark:bg-civic-800/30 dark:text-civic-200'
          : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      {isInclusivePriority && (
        <ShieldCheck
          className="h-3 w-3 shrink-0 text-civic-500 dark:text-civic-300"
          aria-hidden="true"
        />
      )}
      {s.communities[community]}
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: VerificationVerdict }) {
  const { language } = useAuth();
  const s = STRINGS[language];

  const styles: Record<VerificationVerdict, string> = {
    appears_resolved:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    appears_partially_resolved:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    appears_unresolved:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    unable_to_verify:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${styles[verdict]}`}
    >
      {s.verdicts[verdict]}
    </span>
  );
}
