import { useCallback, useEffect, useRef, useState } from 'react';
import { LANGUAGE_LABELS, UI_TRANSLATIONS } from '@shared/constants';
import type {
  DashboardStats,
  PublicCivicIssue,
  SupportedLanguage,
} from '@shared/types';
import {
  Camera,
  ClipboardCheck,
  Compass,
  Globe,
  Home,
  LogIn,
  LogOut,
  Shield,
  User,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CivicLensLogo } from './components/CivicLensLogo';
import { IssueDetailModal } from './components/IssueDetailModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiFetch } from './lib/api';
import type { OfflineIssueDraft } from './lib/offlineDrafts';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { MunicipalDashboard } from './pages/MunicipalDashboard';
import { MyIssuesPage } from './pages/MyIssuesPage';
import { ReportPage } from './pages/ReportPage';

type CitizenTab = 'home' | 'explore' | 'report' | 'my-issues';

function MainShell() {
  const {
    user,
    language,
    setLanguage,
    openAuthModal,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<CitizenTab>('home');
  const [municipalMode, setMunicipalMode] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [issues, setIssues] = useState<PublicCivicIssue[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('issue');
    } catch {
      return null;
    }
  });
  const [pendingDraft, setPendingDraft] = useState<OfflineIssueDraft | null>(
    null
  );

  const t = UI_TRANSLATIONS[language];

  const loadData = useCallback(async () => {
    try {
      const [issRes, statRes] = await Promise.all([
        apiFetch<{ issues: PublicCivicIssue[] }>('/api/issues'),
        apiFetch<{ stats: DashboardStats }>('/api/stats'),
      ]);
      setIssues(issRes.issues);
      setStats(statRes.stats);
    } catch {
      // keep existing state when offline
    } finally {
      setLoadingIssues(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, user?.uid]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        // User declined or unavailable
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const handleToggleSupport = async (issueId: string) => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const res = await apiFetch<{ issue: PublicCivicIssue }>(
        `/api/issues/${issueId}/support`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      setIssues((prev) =>
        prev.map((i) => (i.id === issueId ? res.issue : i))
      );
      apiFetch<{ stats: DashboardStats }>('/api/stats')
        .then((s) => setStats(s.stats))
        .catch(() => {});
    } catch {
      // handled silently or modal
    }
  };

  const handleIssueUpdated = (updated: PublicCivicIssue) => {
    setIssues((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((i) => (i.id === updated.id ? updated : i));
    });
    apiFetch<{ stats: DashboardStats }>('/api/stats')
      .then((s) => setStats(s.stats))
      .catch(() => {});
  };

  const handleResumeDraft = (draft: OfflineIssueDraft) => {
    setPendingDraft(draft);
    setMunicipalMode(false);
    setTab('report');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-900 sm:pb-24">
      {/* Sticky Minimal Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => {
              setMunicipalMode(false);
              setTab('home');
            }}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <CivicLensLogo size={30} />
            <div>
              <span className="block text-sm font-semibold leading-tight text-slate-900">
                CivicLens AI
              </span>
              <span className="hidden text-[11px] text-slate-500 sm:block">
                Beyond Reporting. Towards Resolution.
              </span>
            </div>
          </button>

          {/* Small Top-Right Profile Menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              aria-expanded={profileMenuOpen}
              aria-label="Open profile and preferences menu"
            >
              {user?.role === 'officer' ? (
                <Shield className="h-4 w-4 text-civic-600" />
              ) : (
                <User className="h-4 w-4 text-slate-600" />
              )}
              <span className="max-w-[110px] truncate">
                {user ? user.displayName : 'Sign In'}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                {user ? (
                  <div className="border-b border-slate-100 px-3 py-2">
                    <div className="text-sm font-semibold text-slate-900">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {user.role === 'officer'
                        ? 'Municipal Officer'
                        : 'Verified Citizen'}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      openAuthModal();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-civic-700 hover:bg-civic-50"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </button>
                )}

                {/* Language Preference */}
                <div className="border-b border-slate-100 px-3 py-2">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Globe className="h-3.5 w-3.5" />
                    Language
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLanguage(l)}
                        className={`rounded-md px-2 py-1 text-xs font-medium ${
                          language === l
                            ? 'bg-civic-500 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {l === 'en' ? 'EN' : l === 'hi' ? 'हिन्दी' : 'मराठी'}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {LANGUAGE_LABELS[language]}
                  </div>
                </div>

                {/* Municipal Dashboard Switch */}
                {user?.role === 'officer' && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setMunicipalMode((m) => !m);
                    }}
                    className="mt-1 flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-civic-700 hover:bg-civic-50"
                  >
                    <Shield className="h-4 w-4" />
                    {municipalMode
                      ? 'Switch to Citizen App'
                      : 'Open Municipal Dashboard'}
                  </button>
                )}

                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setMunicipalMode(false);
                      logout();
                    }}
                    className="mt-1 flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-4 sm:py-6">
        {loadingIssues && issues.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading CivicLens AI...
          </div>
        ) : municipalMode ? (
          <MunicipalDashboard
            issues={issues}
            onRefreshIssues={loadData}
            onOpenIssue={(id) => setSelectedIssueId(id)}
            onExitMunicipal={() => setMunicipalMode(false)}
          />
        ) : (
          <>
            {tab === 'home' && (
              <HomePage
                issues={issues}
                stats={stats}
                userLocation={userLocation}
                onRequestLocation={requestLocation}
                onNavigateTab={setTab}
                onOpenIssue={(id) => setSelectedIssueId(id)}
                onToggleSupport={handleToggleSupport}
              />
            )}
            {tab === 'explore' && (
              <ExplorePage
                issues={issues}
                userLocation={userLocation}
                onRequestLocation={requestLocation}
                onOpenIssue={(id) => setSelectedIssueId(id)}
                onToggleSupport={handleToggleSupport}
              />
            )}
            {tab === 'report' && (
              <ReportPage
                initialLocation={userLocation}
                pendingDraft={pendingDraft}
                onDraftConsumed={() => setPendingDraft(null)}
                onCreatedOrSupported={handleIssueUpdated}
                onOpenIssue={(id) => setSelectedIssueId(id)}
              />
            )}
            {tab === 'my-issues' && (
              <MyIssuesPage
                issues={issues}
                onOpenIssue={(id) => setSelectedIssueId(id)}
                onToggleSupport={handleToggleSupport}
                onResumeOfflineDraft={handleResumeDraft}
              />
            )}
          </>
        )}
      </main>

      {/* Exactly 4 Bottom Navigation Tabs */}
      {!municipalMode && (
        <nav
          aria-label="Primary navigation"
          className="no-print pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white"
        >
          <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'home'
                  ? 'text-civic-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Home className="h-5 w-5" />
              <span>{t.home}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('explore')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'explore'
                  ? 'text-civic-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Compass className="h-5 w-5" />
              <span>{t.explore}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('report')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'report'
                  ? 'text-civic-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="h-5 w-5" />
              <span>{t.report}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('my-issues')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'my-issues'
                  ? 'text-civic-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardCheck className="h-5 w-5" />
              <span>{t.myIssues}</span>
            </button>
          </div>
        </nav>
      )}

      <IssueDetailModal
        issueId={selectedIssueId}
        onClose={() => setSelectedIssueId(null)}
        onIssueUpdated={handleIssueUpdated}
      />

      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}
