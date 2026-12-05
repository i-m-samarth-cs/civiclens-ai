import { useEffect, useState } from 'react';
import type { IssueCategory, PublicCivicIssue } from '@shared/types';
import {
  AlertCircle,
  Bell,
  BellOff,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  MapPin,
  Printer,
  Share2,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { compressAndStripImage } from '../lib/imageUtils';
import { STRINGS } from '../lib/i18n';
import {
  AffectedCommunityChip,
  CategoryLabel,
  PriorityBadge,
  StatusBadge,
  VerdictBadge,
} from './Badges';
import { EvidenceGallery } from './ui/evidence-gallery';
import { LeafletMap } from './LeafletMap';

const CIVIC_CONNECT_HINTS: Partial<Record<IssueCategory, string>> = {
  water_leakage:
    'Inspection hypothesis: prolonged water leakage can weaken road asphalt and cause nearby potholes.',
  roads_potholes:
    'Inspection hypothesis: check nearby water valves or drainage lines if surface pooling is present.',
  drainage_flooding:
    'Inspection hypothesis: nearby solid-waste accumulation can obstruct stormwater drains.',
  garbage_sanitation:
    'Inspection hypothesis: accumulated waste near curbs often clogs adjacent stormwater inlets.',
  footpaths_walkways:
    'Inspection hypothesis: check nearby wheelchair ramps and tactile paving for continuous accessible routing.',
};

interface IssueDetailModalProps {
  issueId: string | null;
  onClose: () => void;
  onIssueUpdated: (issue: PublicCivicIssue) => void;
}

export function IssueDetailModal({
  issueId,
  onClose,
  onIssueUpdated,
}: IssueDetailModalProps) {
  const { user, language, openAuthModal } = useAuth();
  const s = STRINGS[language];
  const d = s.detail;
  const c = s.card;

  const [issue, setIssue] = useState<PublicCivicIssue | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  useEffect(() => {
    if (!issueId) {
      setIssue(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    setNotice(null);
    setDisputeOpen(false);
    setDisputeReason('');

    apiFetch<{ issue: PublicCivicIssue }>(`/api/issues/${issueId}`)
      .then((res) => {
        if (active) setIssue(res.issue);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load issue.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [issueId]);

  if (!issueId) return null;

  const handleSupport = async () => {
    if (!issue) return;
    if (!user) {
      openAuthModal();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${issue.id}/support`,
        {
          method: 'POST',
          body: JSON.stringify({
            action: issue.hasSupported ? 'remove' : 'support',
          }),
        }
      );
      setIssue(res.issue);
      onIssueUpdated(res.issue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update support.');
    } finally {
      setBusy(false);
    }
  };

  const handleFollow = async () => {
    if (!issue) return;
    if (!user) {
      openAuthModal();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${issue.id}/follow`,
        { method: 'POST' }
      );
      setIssue(res.issue);
      onIssueUpdated(res.issue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update follow.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !issue) return;
    if (!user) {
      openAuthModal();
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const compressed = await compressAndStripImage(file);
      const fd = new FormData();
      fd.append('image', compressed);
      fd.append('caption', 'Additional community evidence photograph');
      const res = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${issue.id}/evidence`,
        { method: 'POST', body: fd }
      );
      setIssue(res.issue);
      onIssueUpdated(res.issue);
      setNotice('Additional photograph attached to complaint evidence.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload evidence.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerificationVote = async (decision: 'confirm' | 'dispute') => {
    if (!issue?.latestRepairVerification) return;
    if (!user) {
      openAuthModal();
      return;
    }
    if (decision === 'dispute' && disputeReason.trim().length < 4) {
      setError('Please write a brief reason explaining what remains unresolved.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${issue.id}/verification-vote`,
        {
          method: 'POST',
          body: JSON.stringify({
            verificationId: issue.latestRepairVerification.id,
            decision,
            reason: decision === 'dispute' ? disputeReason.trim() : undefined,
          }),
        }
      );
      setIssue(res.issue);
      onIssueUpdated(res.issue);
      setDisputeOpen(false);
      setNotice(
        decision === 'confirm'
          ? 'Repair confirmation recorded.'
          : 'Dispute recorded and flagged for municipal officer review.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record feedback.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyStructured = async () => {
    if (!issue) return;
    const summary = [
      `CIVICLENS AI — CITIZEN-GENERATED INFRASTRUCTURE REPORT (Not an official government document)`,
      `ID: ${issue.id}`,
      `Title: ${issue.title}`,
      `Category: ${s.categories[issue.category]} | Dept: ${issue.department}`,
      `Status: ${s.statuses[issue.status]} | Priority: ${s.priorities[issue.priority.level]} (${issue.priority.score}/100)`,
      `Location: ${issue.location.addressLabel} (${issue.location.lat.toFixed(5)}, ${issue.location.lng.toFixed(5)})`,
      `Community Support: ${issue.supportCount}`,
      `Description: ${issue.description}`,
      `Human Impact: ${issue.humanImpactSummary}`,
      `Link: ${window.location.origin}/?issue=${issue.id}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setNotice(d.copiedNotice);
    } catch {
      setError('Could not access clipboard.');
    }
  };

  const handleShare = async () => {
    if (!issue) return;
    const shareUrl = `${window.location.origin}/?issue=${issue.id}`;
    const text = `${issue.title} — ${issue.location.addressLabel} (${issue.priority.score}/100)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CivicLens AI', text, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      setNotice(d.copiedNotice);
    } catch {
      setNotice(shareUrl);
    }
  };

  const ver = issue?.latestRepairVerification;
  const connectHint = issue ? CIVIC_CONNECT_HINTS[issue.category] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={d.recordLabel}
    >
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {d.recordLabel} {issue ? `· ${issue.id}` : ''}
            </span>
          </div>
          <div className="no-print flex items-center gap-1.5">
            {issue && (
              <>
                <button
                  type="button"
                  onClick={handleCopyStructured}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Copy className="h-4 w-4" />
                  <span className="hidden sm:inline">{d.copyComplaint}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">{d.share}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" />
                  <span className="hidden sm:inline">{d.print}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-4 sm:p-6">
          {loading && (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading...
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {issue && (
            <>
              {/* Title & Metadata */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge
                    level={issue.priority.level}
                    score={issue.priority.score}
                    urgentHazard={issue.priorityFactors.urgentHazard}
                  />
                  <StatusBadge status={issue.status} />
                </div>

                <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100 sm:text-xl">
                  {issue.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {issue.location.addressLabel}
                  </span>
                  <span>
                    <CategoryLabel category={issue.category} />
                  </span>
                  <span>{issue.department}</span>
                  <span>{issue.reporterLabel}</span>
                </div>
              </div>

              {/* Action Bar */}
              <div className="no-print flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSupport}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                    issue.hasSupported
                      ? 'border-civic-500 bg-civic-500 text-white dark:border-blue-600 dark:bg-blue-600'
                      : 'border-slate-300 bg-white text-slate-800 hover:border-civic-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>
                    {issue.hasSupported ? c.supported : c.support} (
                    {issue.supportCount})
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFollow}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ${
                    issue.isFollowing
                      ? 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {issue.isFollowing ? (
                    <Bell className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                  ) : (
                    <BellOff className="h-4 w-4" />
                  )}
                  <span>
                    {issue.isFollowing ? d.following : d.follow} (
                    {issue.followerCount})
                  </span>
                </button>

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Camera className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                  <span>{d.addPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAddEvidence}
                    disabled={busy}
                  />
                </label>

                {issue.duplicateReportsPrevented > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Users className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                    {issue.duplicateReportsPrevented} {c.merged}
                  </span>
                )}
              </div>

              {/* CivicVerify Before/After Section */}
              {ver && (
                <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4 dark:border-teal-800 dark:bg-teal-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {d.repairTitle}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {ver.uploadedByName} ·{' '}
                        {new Date(ver.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <VerdictBadge verdict={ver.verdict} />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                      <div className="border-b border-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {d.beforeLabel}
                      </div>
                      <img
                        src={ver.beforeImageUrl}
                        alt={d.beforeLabel}
                        className="h-48 w-full object-cover"
                      />
                    </div>
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                      <div className="border-b border-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {d.afterLabel}
                      </div>
                      <img
                        src={ver.afterImageUrl}
                        alt={d.afterLabel}
                        className="h-48 w-full object-cover"
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    {ver.explanation}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {ver.uncertaintyNote}
                  </p>

                  <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-teal-200/70 pt-3 dark:border-teal-800">
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <strong>{ver.citizenConfirmations}</strong> ·{' '}
                      <strong>{ver.citizenDisputes}</strong>
                      {ver.disputeFlagged && (
                        <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-800 dark:bg-red-950 dark:text-red-200">
                          Flagged
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleVerificationVote('confirm')}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          issue.myVerificationVote === 'confirm'
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {d.confirmResolved}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDisputeOpen((v) => !v)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          issue.myVerificationVote === 'dispute'
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-slate-300 bg-white text-slate-800 hover:border-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        {d.disputeBtn}
                      </button>
                    </div>
                  </div>

                  {disputeOpen && (
                    <div className="space-y-2 rounded-lg border border-red-200 bg-white p-3 dark:border-red-800 dark:bg-slate-900">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        {d.disputePrompt}
                      </label>
                      <input
                        type="text"
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDisputeOpen(false)}
                          className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {d.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleVerificationVote('dispute')}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          {d.submitDispute}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Evidence Photos */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {d.evidenceTitle} ({issue.evidence?.length || 1})
                </h3>
                <EvidenceGallery
                  title={issue.title}
                  items={
                    issue.evidence && issue.evidence.length > 0
                      ? issue.evidence
                      : [
                          {
                            id: 'primary',
                            imageUrl: issue.primaryImageUrl,
                            caption: d.evidenceTitle,
                            uploadedByLabel: issue.reporterLabel,
                            createdAt: issue.createdAt,
                          },
                        ]
                  }
                />
              </section>

              {/* Description & CivicShield Human Impact */}
              <div className="grid gap-4 sm:grid-cols-2">
                <section className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {d.descriptionTitle}
                  </h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {issue.description}
                  </p>
                  {issue.aiAnalysis?.suggestedAction && (
                    <p className="border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      <strong>{d.suggestedAction}:</strong>{' '}
                      {issue.aiAnalysis.suggestedAction}
                    </p>
                  )}
                </section>

                <section className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900 dark:bg-blue-950/30">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-blue-900 dark:text-blue-200">
                    <ShieldCheck className="h-4 w-4 text-civic-500 dark:text-blue-400" />
                    <h3>{d.humanImpactTitle}</h3>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    {issue.humanImpactSummary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {issue.affectedCommunities.map((cm) => (
                      <AffectedCommunityChip key={cm} community={cm} />
                    ))}
                  </div>
                </section>
              </div>

              {/* CivicConnect Related Infrastructure Hypothesis */}
              {connectHint && (
                <section className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-civic-500 dark:text-blue-400" />
                  <div>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {d.relatedHintTitle}:
                    </strong>{' '}
                    {connectHint}
                  </div>
                </section>
              )}

              {/* CivicPulse Priority Explanation */}
              <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {d.priorityTitle} ({issue.priority.score}/100)
                  </h3>
                  <PriorityBadge
                    level={issue.priority.level}
                    urgentHazard={issue.priorityFactors.urgentHazard}
                  />
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {issue.priority.explanation}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    25%: <strong>{issue.priority.breakdown.severityContribution}</strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    20%: <strong>{issue.priority.breakdown.safetyContribution}</strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    20%: <strong>{issue.priority.breakdown.vulnerableContribution}</strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    20%: <strong>{issue.priority.breakdown.supportContribution}</strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    10%: <strong>{issue.priority.breakdown.timeContribution}</strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    5%: <strong>{issue.priority.breakdown.evidenceContribution}</strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {d.advisoryNote}
                </p>
              </section>

              {/* Location Map */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {d.locationTitle} ({issue.location.lat.toFixed(5)},{' '}
                  {issue.location.lng.toFixed(5)})
                </h3>
                <LeafletMap
                  issues={[issue]}
                  center={{
                    lat: issue.location.lat,
                    lng: issue.location.lng,
                  }}
                  zoom={16}
                  heightClass="h-52"
                />
              </section>

              {/* Status Timeline */}
              {issue.statusHistory && issue.statusHistory.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {d.timelineTitle}
                  </h3>
                  <ol className="space-y-2.5 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
                    {issue.statusHistory.map((h) => (
                      <li key={h.id} className="relative text-xs">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-civic-500 dark:border-slate-900 dark:bg-blue-500" />
                        <div className="flex flex-wrap items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                          <span>{s.statuses[h.toStatus]}</span>
                          <span className="inline-flex items-center gap-1 font-normal text-slate-500 dark:text-slate-400">
                            <Clock className="h-3 w-3" />
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">
                          {h.reason} — <span>{h.changedByName}</span>
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
