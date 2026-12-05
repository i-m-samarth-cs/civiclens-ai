import type { SupportedLanguage } from '@shared/types';
import {
  Download,
  Eye,
  Globe,
  LogIn,
  LogOut,
  Moon,
  Phone,
  Shield,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { STRINGS } from '../lib/i18n';

interface ProfilePageProps {
  onOpenMunicipal: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export function ProfilePage({
  onOpenMunicipal,
  canInstallPwa,
  onInstallPwa,
}: ProfilePageProps) {
  const { user, language, setLanguage, openAuthModal, logout } = useAuth();
  const { theme, setTheme, largeText, setLargeText } = useTheme();
  const p = STRINGS[language].profile;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* User Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-civic-50 text-civic-500 dark:bg-civic-800/40 dark:text-civic-300">
              {user?.role === 'officer' ? (
                <Shield className="h-6 w-6" />
              ) : (
                <User className="h-6 w-6" />
              )}
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {user ? user.displayName : p.guestLabel}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? user.role === 'officer'
                    ? p.officerRole
                    : p.citizenRole
                  : p.subtitle}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
            >
              <LogOut className="h-4 w-4" />
              {p.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-civic-500 px-4 text-xs font-semibold text-white hover:bg-civic-600 dark:bg-civic-400 dark:text-slate-950"
            >
              <LogIn className="h-4 w-4" />
              {p.signInBtn}
            </button>
          )}
        </div>
      </section>

      {/* Municipal Authority Link (Officers) */}
      {user?.role === 'officer' && (
        <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {p.municipalTitle}
            </div>
            <button
              type="button"
              onClick={onOpenMunicipal}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-civic-500 px-4 text-xs font-semibold text-white hover:bg-civic-600 dark:bg-blue-600"
            >
              <Shield className="h-4 w-4" />
              {p.openMunicipalBtn}
            </button>
          </div>
        </section>
      )}

      {/* Language Switcher */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Globe className="h-4 w-4 text-civic-500 dark:text-blue-400" />
          <h2>{p.languageTitle}</h2>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिन्दी' },
              { code: 'mr', label: 'मराठी' },
            ] as Array<{ code: SupportedLanguage; label: string }>
          ).map((item) => (
            <button
              type="button"
              onClick={() => setLanguage(item.code)}
              className={`min-h-[44px] rounded-lg border text-sm font-medium ${
                language === item.code
                  ? 'border-civic-500 bg-civic-500 text-white dark:border-civic-400 dark:bg-civic-400 dark:text-slate-950'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Day & Night Display Mode */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          {theme === 'dark' ? (
            <Moon className="h-4 w-4 text-blue-400" />
          ) : (
            <Sun className="h-4 w-4 text-amber-500" />
          )}
          <h2>{p.appearanceTitle}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border text-sm font-medium ${
              theme === 'light'
                ? 'border-civic-500 bg-civic-500 text-white'
                : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <Sun className="h-4 w-4" />
            {p.dayLabel}
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border text-sm font-medium ${
              theme === 'dark'
                ? 'border-civic-400 bg-civic-400 text-slate-950'
                : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <Moon className="h-4 w-4" />
            {p.nightLabel}
          </button>
        </div>
      </section>

      {/* Senior Citizen Larger Text Accessibility */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Eye className="h-4 w-4 text-civic-500 dark:text-blue-400" />
              <span>{p.largeTextLabel}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {p.largeTextDesc}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={largeText}
            onClick={() => setLargeText(!largeText)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              largeText
                ? 'bg-civic-500 dark:bg-blue-600'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                largeText ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* PWA Install */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Download className="h-4 w-4 text-civic-500 dark:text-blue-400" />
            <h2>{p.installTitle}</h2>
          </div>
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="min-h-[38px] rounded-lg bg-civic-500 px-3 text-xs font-semibold text-white hover:bg-civic-600 dark:bg-blue-600"
            >
              {p.installBtn}
            </button>
          )}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {p.installAndroid}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {p.installIos}
        </p>
      </section>

      {/* Emergency 112 & Privacy */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {p.emergencyTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {p.emergencyDesc}
            </p>
          </div>
          <a
            href="tel:112"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            <Phone className="h-4 w-4" />
            {p.call112}
          </a>
        </div>

        <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <ShieldCheck className="h-4 w-4 text-civic-500 dark:text-blue-400" />
            <span>{p.privacyTitle}</span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {p.privacyDesc}
          </p>
        </div>
      </section>
    </div>
  );
}
