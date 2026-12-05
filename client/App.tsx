import { useCallback, useEffect, useState } from 'react';
import type {
  DashboardStats,
  NotificationItem,
  PublicCivicIssue,
} from '@shared/types';
import {
  Bell,
  Camera,
  ClipboardCheck,
  Compass,
  Home,
  LogIn,
  Moon,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CivicLensLogo } from './components/CivicLensLogo';
import { IssueDetailModal } from './components/IssueDetailModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { apiFetch } from './lib/api';
import { STRINGS } from './lib/i18n';
import type { OfflineIssueDraft } from './lib/offlineDrafts';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { MunicipalDashboard } from './pages/MunicipalDashboard';
import { MyIssuesPage } from './pages/MyIssuesPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportPage } from './pages/ReportPage';

type CitizenTab = 'home' | 'explore' | 'report' | 'my-issues' | 'profile';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function MainShell() {
  const { user, language, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const s = STRINGS[language];

  const [tab, setTab] = useState<CitizenTab>('home');
  const [municipalMode, setMunicipalMode] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [issues, setIssues] = useState<PublicCivicIssue[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [explorePreset, setExplorePreset] = useState<
    'safety' | 'accessibility' | null
  >(null);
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
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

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
    if (!user) {
      setNotifications([]);
      return;
    }
    apiFetch<{ notifications: NotificationItem[] }>('/api/me/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, [user, issues.length]);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {},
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
        .then((st) => setStats(st.stats))
        .catch(() => {});
    } catch {
      // ignore
    }
  };

  const handleIssueUpdated = (updated: PublicCivicIssue) => {
    setIssues((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((i) => (i.id === updated.id ? updated : i));
    });
    apiFetch<{ stats: DashboardStats }>('/api/stats')
      .then((st) => setStats(st.stats))
      .catch(() => {});
  };

  const handleResumeDraft = (draft: OfflineIssueDraft) => {
    setPendingDraft(draft);
    setMunicipalMode(false);
    setTab('report');
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] pb-24 text-slate-900 dark:bg-[#0F141A] dark:text-slate-100">
      {/* Minimal Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#161D26]">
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
              <span className="block text-sm font-semibold leading-tight text-slate-900 dark:text-slate-100">
                {s.appName}
              </span>
              <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                {s.tagline}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            {/* Day / Night 1-tap toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? s.header.dayMode : s.header.nightMode
              }
              title={theme === 'dark' ? s.header.dayMode : s.header.nightMode}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            {/* Notifications Button */}
            {user && (
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={s.header.notifications}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-civic-500 dark:bg-civic-400" />
                )}
              </button>
            )}

            {/* Officer Portal Quick Toggle */}
            {user?.role === 'officer' && (
              <button
                type="button"
                onClick={() => setMunicipalMode((m) => !m)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-civic-200 bg-civic-50 px-3 text-xs font-semibold text-civic-700 hover:bg-civic-100 dark:border-civic-700 dark:bg-civic-800/40 dark:text-civic-200"
              >
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {municipalMode
                    ? s.header.citizenView
                    : s.header.municipalView}
                </span>
              </button>
            )}

            {/* Sign In Button when guest */}
            {!user && (
              <button
                type="button"
                onClick={openAuthModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-civic-500 px-3 text-xs font-semibold text-white hover:bg-civic-600 dark:bg-civic-400 dark:text-slate-950"
              >
                <LogIn className="h-4 w-4" />
                <span>{s.header.signIn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* In-app Notifications Sheet */}
      {notifOpen && (
        <div className="no-print mx-auto max-w-5xl px-4 pt-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {s.header.notifications}
              </h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {s.header.noNotifications}
              </p>
            ) : (
              <ul className="space-y-2">
                {notifications.slice(0, 6).map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setSelectedIssueId(n.issueId);
                      }}
                      className="w-full rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-left text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70"
                    >
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {n.issueTitle} · {s.statuses[n.toStatus]}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {n.reason || n.actorName} ·{' '}
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-4 sm:py-6">
        {loadingIssues && issues.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Loading...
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
                onExploreWithFilter={(preset) => {
                  setExplorePreset(preset);
                  setTab('explore');
                }}
                onOpenIssue={(id) => setSelectedIssueId(id)}
                onToggleSupport={handleToggleSupport}
              />
            )}
            {tab === 'explore' && (
              <ExplorePage
                issues={issues}
                userLocation={userLocation}
                presetFilter={explorePreset}
                onPresetConsumed={() => setExplorePreset(null)}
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
            {tab === 'profile' && (
              <ProfilePage
                onOpenMunicipal={() => setMunicipalMode(true)}
                canInstallPwa={Boolean(installPrompt)}
                onInstallPwa={handleInstallPwa}
              />
            )}
          </>
        )}
      </main>

      {/* Clean 5-Destination Bottom Navigation (Direct Tap, Zero Dropdowns) */}
      {!municipalMode && (
        <nav
          aria-label="Primary navigation"
          className="no-print pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#161D26]"
        >
          <div className="mx-auto grid h-16 max-w-2xl grid-cols-5">
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'home'
                  ? 'text-civic-500 dark:text-civic-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Home className="h-5 w-5" />
              <span className="truncate">{s.nav.home}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('explore')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'explore'
                  ? 'text-civic-500 dark:text-civic-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Compass className="h-5 w-5" />
              <span className="truncate">{s.nav.explore}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('report')}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold"
            >
              <span
                className={`flex h-9 w-12 items-center justify-center rounded-xl transition ${
                  tab === 'report'
                    ? 'bg-civic-600 text-white shadow-sm dark:bg-civic-300 dark:text-slate-950'
                    : 'bg-civic-500 text-white hover:bg-civic-600 dark:bg-civic-400 dark:text-slate-950'
                }`}
              >
                <Camera className="h-5 w-5" />
              </span>
              <span className="truncate text-civic-600 dark:text-civic-300">
                {s.nav.report}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('my-issues')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'my-issues'
                  ? 'text-civic-500 dark:text-civic-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ClipboardCheck className="h-5 w-5" />
              <span className="truncate">{s.nav.myReports}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                tab === 'profile'
                  ? 'text-civic-500 dark:text-civic-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <User className="h-5 w-5" />
              <span className="truncate">{s.nav.profile}</span>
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
    <ThemeProvider>
      <AuthProvider>
        <MainShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
