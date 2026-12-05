import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_OPTIONS,
  DEPARTMENT_OPTIONS,
  PUNE_DEFAULT_COORDS,
  STATUS_LABELS,
  STATUS_ORDER,
} from '@shared/constants';
import type {
  DashboardStats,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  PublicCivicIssue,
  RepairVerification,
} from '@shared/types';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Map as MapIcon,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { compressAndStripImage } from '../lib/imageUtils';
import { PriorityBadge, StatusBadge, VerdictBadge } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';

interface MunicipalDashboardProps {
  issues: PublicCivicIssue[];
  onRefreshIssues: () => Promise<void>;
  onOpenIssue: (issueId: string) => void;
  onExitMunicipal: () => void;
}

type MunicipalSection = 'overview' | 'complaints' | 'map' | 'resolutions';

export function MunicipalDashboard({
  issues,
  onRefreshIssues,
  onOpenIssue,
  onExitMunicipal,
}: MunicipalDashboardProps) {
  const { user, openAuthModal } = useAuth();
  const [section, setSection] = useState<MunicipalSection>('overview');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [briefing, setBriefing] = useState<{
    summary: string;
    source: string;
  } | null>(null);
  const [repairQueue, setRepairQueue] = useState<
    Array<{ issue: PublicCivicIssue; verification: RepairVerification }>
  >([]);

  const [catFilter, setCatFilter] = useState<IssueCategory | 'all'>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<IssueStatus>('under_review');
  const [editDept, setEditDept] = useState<string>(DEPARTMENT_OPTIONS[0]);
  const [editReason, setEditReason] = useState('');
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [overrideLevel, setOverrideLevel] = useState<PriorityLevel>('high');
  const [overrideReason, setOverrideReason] = useState('');

  const [repairTargetId, setRepairTargetId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMunicipalSummary = useCallback(async () => {
    if (!user || user.role !== 'officer') return;
    try {
      const res = await apiFetch<{
        stats: DashboardStats;
        briefing: { summary: string; source: string };
        repairQueue: Array<{
          issue: PublicCivicIssue;
          verification: RepairVerification;
        }>;
      }>('/api/municipal/summary');
      setStats(res.stats);
      setBriefing(res.briefing);
      setRepairQueue(res.repairQueue);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load municipal summary.'
      );
    }
  }, [user]);

  useEffect(() => {
    loadMunicipalSummary();
  }, [loadMunicipalSummary, issues]);

  const filteredComplaints = useMemo(() => {
    return issues
      .filter((i) => {
        if (catFilter !== 'all' && i.category !== catFilter) return false;
        if (deptFilter !== 'all' && i.department !== deptFilter) return false;
        if (statusFilter !== 'all' && i.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.priority.score - a.priority.score);
  }, [issues, catFilter, deptFilter, statusFilter]);

  const unresolvedCandidates = useMemo(
    () =>
      issues
        .filter((i) => i.status !== 'resolved')
        .sort((a, b) => b.priority.score - a.priority.score),
    [issues]
  );

  useEffect(() => {
    if (!repairTargetId && unresolvedCandidates.length > 0) {
      setRepairTargetId(unresolvedCandidates[0].id);
    }
  }, [unresolvedCandidates, repairTargetId]);

  if (!user || user.role !== 'officer') {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <Shield className="mx-auto h-10 w-10 text-civic-600" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          Municipal Officer Access Required
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          This protected workspace is restricted to authorized municipal officer accounts.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[44px] rounded-lg bg-civic-500 px-4 py-2 text-sm font-semibold text-white hover:bg-civic-600"
          >
            Sign In as Officer
          </button>
          <button
            type="button"
            onClick={onExitMunicipal}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to Citizen App
          </button>
        </div>
      </div>
    );
  }

  const startEdit = (iss: PublicCivicIssue) => {
    setEditingId(iss.id);
    setEditStatus(iss.status);
    setEditDept(iss.department);
    setEditReason('');
    setOverrideEnabled(iss.priority.isOverridden);
    setOverrideLevel(iss.priority.level);
    setOverrideReason(iss.priority.overrideReason || '');
    setError(null);
    setNotice(null);
  };

  const handleSaveOfficerUpdate = async (issueId: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/municipal/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          department: editDept,
          reason: editReason.trim() || undefined,
          priorityOverride: {
            enabled: overrideEnabled,
            level: overrideEnabled ? overrideLevel : undefined,
            reason: overrideEnabled ? overrideReason.trim() : undefined,
          },
        }),
      });
      setEditingId(null);
      await onRefreshIssues();
      await loadMunicipalSummary();
      setNotice('Complaint updated and logged in status history.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickResolve = async (issueId: string) => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/municipal/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'resolved',
          reason: 'Officer reviewed repair evidence and marked resolved.',
        }),
      });
      await onRefreshIssues();
      await loadMunicipalSummary();
      setNotice('Complaint marked as Resolved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickReopen = async (issueId: string) => {
    const reason = window.prompt(
      'Enter reason for reopening this disputed/resolved complaint:'
    );
    if (!reason || reason.trim().length < 4) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/municipal/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'under_review',
          reason: reason.trim(),
        }),
      });
      await onRefreshIssues();
      await loadMunicipalSummary();
      setNotice('Complaint reopened for inspection.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reopen.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadRepairPhoto = async (
    issueId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !issueId) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const compressed = await compressAndStripImage(file);
      const fd = new FormData();
      fd.append('image', compressed);
      await apiFetch(`/api/municipal/issues/${issueId}/verify-repair`, {
        method: 'POST',
        body: fd,
      });
      await onRefreshIssues();
      await loadMunicipalSummary();
      setSection('resolutions');
      setNotice(
        'After-repair photo uploaded and assessed by CivicVerify. Status updated to Repair Submitted.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to verify repair photo.'
      );
    } finally {
      setBusy(false);
    }
  };

  const navItems: Array<{
    id: MunicipalSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'complaints',
      label: 'Complaints',
      icon: <ClipboardList className="h-4 w-4" />,
    },
    {
      id: 'map',
      label: 'Map',
      icon: <MapIcon className="h-4 w-4" />,
    },
    {
      id: 'resolutions',
      label: 'Resolutions',
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Advisory Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <div>
          <strong>Municipal Operations Dashboard:</strong> CivicPulse priority
          scores and CivicVerify visual checks are advisory tools and do not
          replace field engineering certification.
        </div>
        <button
          type="button"
          onClick={onExitMunicipal}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Citizen View
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row">
        {/* 4-Section Sidebar */}
        <aside className="shrink-0 lg:w-56">
          <nav
            aria-label="Municipal dashboard navigation"
            className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-1"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium lg:justify-start lg:text-sm ${
                  section === item.id
                    ? 'bg-civic-500 text-white dark:bg-blue-600'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Total Complaints</div>
                  <div className="mt-1 text-2xl font-semibold text-slate-900">
                    {stats?.totalIssues ?? issues.length}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Critical Priority</div>
                  <div className="mt-1 text-2xl font-semibold text-red-700">
                    {stats?.criticalPriorityIssues ?? 0}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Disputed Repairs</div>
                  <div className="mt-1 text-2xl font-semibold text-amber-700">
                    {stats?.disputedRepairs ?? 0}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">
                    Duplicates Prevented
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-civic-700">
                    {stats?.duplicatesPrevented ?? 0}
                  </div>
                </div>
              </div>

              {briefing && (
                <div className="rounded-xl border border-civic-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      High-Priority Action Summary
                    </h2>
                    <span className="rounded bg-civic-50 px-2 py-0.5 text-[11px] font-medium text-civic-700">
                      {briefing.source === 'gemini'
                        ? 'Gemini Summary'
                        : 'Priority Digest'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {briefing.summary}
                  </p>
                </div>
              )}

              {/* Department Workload */}
              {stats && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Complaints by Department (Database-Derived)
                  </h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {Object.entries(stats.byDepartment).map(([dept, count]) => (
                      <div
                        key={dept}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-700">
                          {dept}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. COMPLAINTS MANAGEMENT */}
          {section === 'complaints' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                <select
                  aria-label="Filter by category"
                  value={catFilter}
                  onChange={(e) =>
                    setCatFilter(e.target.value as IssueCategory | 'all')
                  }
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="all">All Categories</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by department"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="all">All Departments</option>
                  {DEPARTMENT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as IssueStatus | 'all')
                  }
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="all">All Statuses</option>
                  {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {filteredComplaints.map((iss) => {
                  const isEditing = editingId === iss.id;
                  return (
                    <div
                      key={iss.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex gap-3">
                          <img
                            src={iss.primaryImageUrl}
                            alt={iss.title}
                            className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <PriorityBadge
                                level={iss.priority.level}
                                score={iss.priority.score}
                                urgentHazard={iss.priorityFactors.urgentHazard}
                              />
                              <StatusBadge status={iss.status} />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {iss.title}
                            </h3>
                            <p className="text-xs text-slate-600">
                              {iss.department} · {iss.location.addressLabel} ·{' '}
                              {iss.supportCount} supports
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenIssue(iss.id)}
                            className="min-h-[36px] rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Evidence
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingId(null) : startEdit(iss)
                            }
                            className="min-h-[36px] rounded-lg bg-slate-800 px-3 text-xs font-medium text-white hover:bg-slate-900"
                          >
                            {isEditing ? 'Cancel' : 'Manage'}
                          </button>
                          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-civic-500 px-3 text-xs font-medium text-white hover:bg-civic-600">
                            <Camera className="h-3.5 w-3.5" />
                            <span>Upload Repair</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) =>
                                handleUploadRepairPhoto(iss.id, e)
                              }
                            />
                          </label>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-700">
                                Status Lifecycle
                              </label>
                              <select
                                value={editStatus}
                                onChange={(e) =>
                                  setEditStatus(e.target.value as IssueStatus)
                                }
                                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                              >
                                {STATUS_ORDER.map((s) => (
                                  <option key={s} value={s}>
                                    {STATUS_LABELS[s]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-700">
                                Assign Department
                              </label>
                              <select
                                value={editDept}
                                onChange={(e) => setEditDept(e.target.value)}
                                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                              >
                                {DEPARTMENT_OPTIONS.map((d) => (
                                  <option key={d} value={d}>
                                    {d}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Update / Reopen Reason
                            </label>
                            <input
                              type="text"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              placeholder="Required if reopening a resolved issue"
                              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                            />
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                              <input
                                type="checkbox"
                                checked={overrideEnabled}
                                onChange={(e) =>
                                  setOverrideEnabled(e.target.checked)
                                }
                              />
                              Override CivicPulse Priority (Authorized Review)
                            </label>
                            {overrideEnabled && (
                              <div className="grid gap-2 sm:grid-cols-3">
                                <select
                                  value={overrideLevel}
                                  onChange={(e) =>
                                    setOverrideLevel(
                                      e.target.value as PriorityLevel
                                    )
                                  }
                                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 text-xs"
                                >
                                  <option value="low">Low</option>
                                  <option value="moderate">Moderate</option>
                                  <option value="high">High</option>
                                  <option value="critical">
                                    Critical Inspection
                                  </option>
                                </select>
                                <input
                                  type="text"
                                  value={overrideReason}
                                  onChange={(e) =>
                                    setOverrideReason(e.target.value)
                                  }
                                  placeholder="Mandatory override reason..."
                                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-2"
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSaveOfficerUpdate(iss.id)}
                              className="min-h-[40px] rounded-lg bg-civic-500 px-4 text-xs font-semibold text-white hover:bg-civic-600 disabled:opacity-50"
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. MAP */}
          {section === 'map' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Municipal Spatial Overview ({filteredComplaints.length}{' '}
                  complaints)
                </h2>
              </div>
              <LeafletMap
                issues={filteredComplaints}
                center={PUNE_DEFAULT_COORDS}
                zoom={13}
                heightClass="h-[58vh]"
                onSelectIssue={onOpenIssue}
              />
            </div>
          )}

          {/* 4. RESOLUTIONS & CIVICVERIFY */}
          {section === 'resolutions' && (
            <div className="space-y-4">
              {/* Upload New Repair Verification */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Submit After-Repair Evidence (CivicVerify)
                </h2>
                <p className="text-xs text-slate-600">
                  Select an active complaint and upload an after-repair photograph. Gemini compares before and after photos side by side with uncertainty notes.
                </p>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <select
                    aria-label="Select complaint for repair verification"
                    value={repairTargetId}
                    onChange={(e) => setRepairTargetId(e.target.value)}
                    className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {unresolvedCandidates.map((i) => (
                      <option key={i.id} value={i.id}>
                        [{i.priority.score}/100] {i.title} ({STATUS_LABELS[i.status]})
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-civic-500 px-4 text-xs font-semibold text-white hover:bg-civic-600">
                    <Camera className="h-4 w-4" />
                    <span>
                      {busy ? 'Analyzing...' : 'Upload After-Repair Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={busy || !repairTargetId}
                      onChange={(e) =>
                        handleUploadRepairPhoto(repairTargetId, e)
                      }
                    />
                  </label>
                </div>
              </div>

              {/* Verification & Citizen Dispute Queue */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Repair Verifications &amp; Citizen Disputes ({repairQueue.length})
                </h3>

                {repairQueue.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No repair verifications submitted yet.
                  </div>
                ) : (
                  repairQueue.map(({ issue, verification }) => (
                    <div
                      key={verification.id}
                      className={`space-y-3 rounded-xl border bg-white p-4 ${
                        verification.disputeFlagged
                          ? 'border-red-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={issue.status} />
                            <VerdictBadge verdict={verification.verdict} />
                            {verification.disputeFlagged && (
                              <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Disputed by Citizens ({verification.citizenDisputes})
                              </span>
                            )}
                          </div>
                          <h4 className="mt-1 text-sm font-semibold text-slate-900">
                            {issue.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-2">
                          {issue.status !== 'resolved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleQuickResolve(issue.id)}
                              className="min-h-[38px] rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              Mark Resolved
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleQuickReopen(issue.id)}
                            className="min-h-[38px] rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Reopen
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="overflow-hidden rounded-lg border border-slate-200">
                          <div className="bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                            Before
                          </div>
                          <img
                            src={verification.beforeImageUrl}
                            alt="Before repair"
                            className="h-40 w-full object-cover"
                          />
                        </div>
                        <div className="overflow-hidden rounded-lg border border-slate-200">
                          <div className="bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                            After
                          </div>
                          <img
                            src={verification.afterImageUrl}
                            alt="After repair"
                            className="h-40 w-full object-cover"
                          />
                        </div>
                      </div>

                      <p className="text-xs text-slate-700">
                        {verification.explanation}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {verification.uncertaintyNote} · Confirmations:{' '}
                        <strong>{verification.citizenConfirmations}</strong> ·
                        Disputes:{' '}
                        <strong>{verification.citizenDisputes}</strong>
                        {verification.lastDisputeReason && (
                          <span className="ml-1 text-red-700">
                            (Latest dispute: &ldquo;{verification.lastDisputeReason}&rdquo;)
                          </span>
                        )}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
