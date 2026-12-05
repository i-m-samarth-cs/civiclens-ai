import { useEffect, useState } from 'react';
import type { PublicCivicIssue } from '@shared/types';
import { FileText, Trash2, UploadCloud, WifiOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STRINGS } from '../lib/i18n';
import {
  deleteOfflineDraft,
  listOfflineDrafts,
  type OfflineIssueDraft,
} from '../lib/offlineDrafts';
import { IssueCard } from '../components/IssueCard';

interface MyIssuesPageProps {
  issues: PublicCivicIssue[];
  onOpenIssue: (issueId: string) => void;
  onToggleSupport: (issueId: string) => void;
  onResumeOfflineDraft: (draft: OfflineIssueDraft) => void;
}

export function MyIssuesPage({
  issues,
  onOpenIssue,
  onToggleSupport,
  onResumeOfflineDraft,
}: MyIssuesPageProps) {
  const { user, language, openAuthModal } = useAuth();
  const m = STRINGS[language].myReports;
  const authStrings = STRINGS[language].auth;

  const [tab, setTab] = useState<'reported' | 'supported' | 'following' | 'drafts'>(
    'reported'
  );
  const [drafts, setDrafts] = useState<OfflineIssueDraft[]>([]);

  const loadDrafts = async () => {
    const items = await listOfflineDrafts();
    setDrafts(items);
  };

  useEffect(() => {
    loadDrafts();
  }, []);

  const reported = issues.filter((i) => i.isMine);
  const supported = issues.filter((i) => i.hasSupported);
  const following = issues.filter((i) => i.isFollowing);

  const activeList =
    tab === 'reported'
      ? reported
      : tab === 'supported'
        ? supported
        : following;

  const handleDeleteDraft = async (id: string) => {
    await deleteOfflineDraft(id);
    await loadDrafts();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {m.title}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {m.subtitle}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('reported')}
            className={`min-h-[38px] rounded-lg px-3 text-xs font-medium ${
              tab === 'reported'
                ? 'bg-civic-500 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {m.reported} ({reported.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('supported')}
            className={`min-h-[38px] rounded-lg px-3 text-xs font-medium ${
              tab === 'supported'
                ? 'bg-civic-500 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {m.supported} ({supported.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('following')}
            className={`min-h-[38px] rounded-lg px-3 text-xs font-medium ${
              tab === 'following'
                ? 'bg-civic-500 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {m.following} ({following.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('drafts');
              loadDrafts();
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
              tab === 'drafts'
                ? 'bg-civic-500 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            {m.drafts} ({drafts.length})
          </button>
        </div>
      </div>

      {tab !== 'drafts' && !user && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {m.signInPrompt}
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="mt-3 min-h-[44px] rounded-lg bg-civic-500 px-5 py-2 text-sm font-semibold text-white hover:bg-civic-600 dark:bg-blue-600"
          >
            {authStrings.title}
          </button>
        </div>
      )}

      {tab !== 'drafts' && user && (
        <div className="grid gap-3 md:grid-cols-2">
          {activeList.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {m.emptyList}
            </div>
          ) : (
            activeList.map((iss) => (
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

      {tab === 'drafts' && (
        <div className="space-y-3">
          {drafts.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {m.noDrafts}
            </div>
          ) : (
            drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-800 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                    <FileText className="h-3 w-3" />
                    {m.draftBadge}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {d.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {d.addressLabel} · {new Date(d.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResumeOfflineDraft(d)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-civic-500 px-3.5 text-xs font-semibold text-white hover:bg-civic-600 dark:bg-blue-600"
                  >
                    <UploadCloud className="h-4 w-4" />
                    {m.resumeDraft}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDraft(d.id)}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 px-3 text-xs text-red-700 hover:bg-red-50 dark:border-slate-700 dark:text-red-400"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
