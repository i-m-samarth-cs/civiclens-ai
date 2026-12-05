import React, { useEffect, useState } from 'react';
import {
  STATUS_LABELS,
  UI_TRANSLATIONS,
} from '@shared/constants';
import type { PublicCivicIssue } from '@shared/types';
import {
  AlertCircle,
  Bell,
  BellOff,
  Camera,
  CheckCircle2,
  Clock,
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
import {
  AffectedCommunityChip,
  CategoryLabel,
  PriorityBadge,
  StatusBadge,
  VerdictBadge,
} from './Badges';
import { LeafletMap } from './LeafletMap';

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

  const t = UI_TRANSLATIONS[language];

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

  const handleVerificationVote = async (
    decision: 'confirm' | 'dispute'
  ) => {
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
          ? 'Thank you — you confirmed this repair.'
          : 'Dispute recorded and flagged for municipal officer review.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record feedback.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (!issue) return;
    const shareUrl = `${window.location.origin}/?issue=${issue.id}`;
    const text = `${issue.title} — ${issue.location.addressLabel} (Priority ${issue.priority.score}/100)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CivicLens AI Complaint', text, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      setNotice('Complaint link copied to clipboard.');
    } catch {
      setNotice('Share link ready: ' + shareUrl);
    }
  };

  const ver = issue?.latestRepairVerification;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Complaint details"
    >
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500">
              Complaint Record {issue ? `· ${issue.id}` : ''}
            </span>
          </div>
          <div className="no-print flex items-center gap-1.5">
            {issue && (
              <>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  aria-label="Share complaint"
                >
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  aria-label="Print complaint report"
                >
                  <Printer className="h-4 w-4" />
                  <span className="hidden sm:inline">Print</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Close complaint details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-4 sm:p-6">
          {loading && (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading complaint details...
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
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

                <h2 className="text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                  {issue.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {issue.location.addressLabel}
                  </span>
                  <span>
                    <CategoryLabel category={issue.category} />
                  </span>
                  <span>Dept: {issue.department}</span>
                  <span>Reported by {issue.reporterLabel}</span>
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
                      ? 'border-civic-500 bg-civic-500 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:border-civic-500'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>
                    {issue.hasSupported ? t.supported : t.supportIssue} (
                    {issue.supportCount})
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFollow}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ${
                    issue.isFollowing
                      ? 'border-civic-200 bg-civic-50 text-civic-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {issue.isFollowing ? (
                    <Bell className="h-4 w-4 text-civic-600" />
                  ) : (
                    <BellOff className="h-4 w-4" />
                  )}
                  <span>
                    {issue.isFollowing ? t.following : t.follow} (
                    {issue.followerCount})
                  </span>
                </button>

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <Camera className="h-4 w-4 text-civic-600" />
                  <span>Add Photo Evidence</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAddEvidence}
                    disabled={busy}
                  />
                </label>

                {issue.duplicateReportsPrevented > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                    <Users className="h-4 w-4 text-civic-600" />
                    {issue.duplicateReportsPrevented} duplicate report
                    {issue.duplicateReportsPrevented === 1 ? '' : 's'} prevented
                  </span>
                )}
              </div>

              {/* CivicVerify Before/After Section (when repair submitted) */}
              {ver && (
                <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Repair Verification (Before &amp; After)
                      </h3>
                      <p className="text-xs text-slate-600">
                        Submitted by {ver.uploadedByName} on{' '}
                        {new Date(ver.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <VerdictBadge verdict={ver.verdict} />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="border-b border-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                        Before (Original Report)
                      </div>
                      <img
                        src={ver.beforeImageUrl}
                        alt="Before repair"
                        className="h-48 w-full object-cover"
                      />
                    </div>
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="border-b border-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                        After (Repair Evidence)
                      </div>
                      <img
                        src={ver.afterImageUrl}
                        alt="After repair"
                        className="h-48 w-full object-cover"
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-800">{ver.explanation}</p>
                  <p className="text-xs text-slate-600">
                    <strong>Note &amp; Uncertainty:</strong> {ver.uncertaintyNote}{' '}
                    Visual AI verification does not certify structural safety.
                  </p>

                  <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-teal-200/70 pt-3">
                    <div className="text-xs text-slate-700">
                      Citizen feedback:{' '}
                      <strong>{ver.citizenConfirmations}</strong> confirmed ·{' '}
                      <strong>{ver.citizenDisputes}</strong> disputed
                      {ver.disputeFlagged && (
                        <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-800">
                          Flagged for officer review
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
                            : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-600'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Confirm Resolved
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDisputeOpen((v) => !v)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          issue.myVerificationVote === 'dispute'
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-slate-300 bg-white text-slate-800 hover:border-red-600'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        Dispute
                      </button>
                    </div>
                  </div>

                  {disputeOpen && (
                    <div className="space-y-2 rounded-lg border border-red-200 bg-white p-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Why does this issue remain unresolved?
                      </label>
                      <input
                        type="text"
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        placeholder="e.g., Patch has already washed out or drain cover is still missing"
                        className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDisputeOpen(false)}
                          className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleVerificationVote('dispute')}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          Submit Dispute
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Evidence Photos */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Evidence Photographs ({issue.evidence?.length || 1})
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(issue.evidence && issue.evidence.length > 0
                    ? issue.evidence
                    : [
                        {
                          id: 'primary',
                          imageUrl: issue.primaryImageUrl,
                          caption: 'Initial report photograph',
                          uploadedByLabel: issue.reporterLabel,
                          createdAt: issue.createdAt,
                          type: 'initial' as const,
                        },
                      ]
                  ).map((ev) => (
                    <div
                      key={ev.id}
                      className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <img
                        src={ev.imageUrl}
                        alt={ev.caption || 'Issue evidence'}
                        className="h-48 w-full object-cover"
                      />
                      <div className="px-3 py-2 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">
                          {ev.caption || 'Evidence'}
                        </div>
                        <div>
                          By {ev.uploadedByLabel} ·{' '}
                          {new Date(ev.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Description & CivicShield Human Impact */}
              <div className="grid gap-4 sm:grid-cols-2">
                <section className="space-y-2 rounded-xl border border-slate-200 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Issue Description
                  </h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {issue.description}
                  </p>
                  {issue.aiAnalysis?.suggestedAction && (
                    <p className="border-t border-slate-100 pt-2 text-xs text-slate-600">
                      <strong>Suggested Action:</strong>{' '}
                      {issue.aiAnalysis.suggestedAction}
                    </p>
                  )}
                </section>

                <section className="space-y-2.5 rounded-xl border border-civic-200 bg-civic-50/40 p-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-civic-800">
                    <ShieldCheck className="h-4 w-4 text-civic-600" />
                    <h3>{t.humanImpact}</h3>
                  </div>
                  <p className="text-sm text-slate-800">
                    {issue.humanImpactSummary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {issue.affectedCommunities.map((c) => (
                      <AffectedCommunityChip key={c} community={c} />
                    ))}
                  </div>
                </section>
              </div>

              {/* CivicPulse Priority Explanation */}
              <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    CivicPulse Priority Breakdown ({issue.priority.score}/100)
                  </h3>
                  <PriorityBadge
                    level={issue.priority.level}
                    urgentHazard={issue.priorityFactors.urgentHazard}
                  />
                </div>
                <p className="text-sm text-slate-700">
                  {issue.priority.explanation}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Severity (25%):{' '}
                    <strong>
                      {issue.priority.breakdown.severityContribution}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Safety Risk (20%):{' '}
                    <strong>
                      {issue.priority.breakdown.safetyContribution}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Vulnerable Impact (20%):{' '}
                    <strong>
                      {issue.priority.breakdown.vulnerableContribution}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Community Support (20%):{' '}
                    <strong>
                      {issue.priority.breakdown.supportContribution}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Time Unresolved (10%):{' '}
                    <strong>
                      {issue.priority.breakdown.timeContribution}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    Evidence Quality (5%):{' '}
                    <strong>
                      {issue.priority.breakdown.evidenceContribution}
                    </strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">{t.safetyAdvisory}</p>
              </section>

              {/* Location Map */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Location ({issue.location.lat.toFixed(5)},{' '}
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
                  <h3 className="text-sm font-semibold text-slate-900">
                    Status Timeline
                  </h3>
                  <ol className="space-y-2.5 border-l-2 border-slate-200 pl-4">
                    {issue.statusHistory.map((h) => (
                      <li key={h.id} className="relative text-xs">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-civic-500" />
                        <div className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                          <span>{STATUS_LABELS[h.toStatus]}</span>
                          <span className="inline-flex items-center gap-1 font-normal text-slate-500">
                            <Clock className="h-3 w-3" />
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600">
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
