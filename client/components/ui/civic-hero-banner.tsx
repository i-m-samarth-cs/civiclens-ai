import { useEffect, useState } from 'react';
import { ArrowRight, Camera, Compass } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { STRINGS } from '@/lib/i18n';

interface CivicHeroBannerProps {
  onReportClick: () => void;
  onExploreClick: () => void;
  className?: string;
}

export function CivicHeroBanner({
  onReportClick,
  onExploreClick,
  className,
}: CivicHeroBannerProps) {
  const { language } = useAuth();
  const h = STRINGS[language].hero;
  const examples = h.examples;
  const [typedText, setTypedText] = useState(examples[0]);

  useEffect(() => {
    setTypedText(examples[0]);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    let wordIdx = 0;
    let charIdx = examples[0].length;
    let deleting = true;
    let pauseTicks = 16;

    const timer = window.setInterval(() => {
      const word = examples[wordIdx] || examples[0];
      if (pauseTicks > 0) {
        pauseTicks -= 1;
        return;
      }

      if (deleting) {
        charIdx -= 1;
        if (charIdx <= 0) {
          deleting = false;
          wordIdx = (wordIdx + 1) % examples.length;
          charIdx = 0;
        }
      } else {
        charIdx += 1;
        if (charIdx >= word.length) {
          deleting = true;
          pauseTicks = 18;
        }
      }

      setTypedText(word.slice(0, Math.max(0, charIdx)));
    }, 65);

    return () => window.clearInterval(timer);
  }, [examples]);

  return (
    <section
      className={cn(
        'animate-civic-rise relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#161D26] sm:p-6',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-civic-100/60 blur-3xl dark:bg-civic-500/15"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center rounded-md border border-civic-200 bg-civic-50 px-2.5 py-1 text-xs font-medium text-civic-700 dark:border-civic-700 dark:bg-civic-800/40 dark:text-civic-200">
            {h.badge}
          </div>

          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            {h.headlineA}{' '}
            <span className="relative inline-block text-civic-500 dark:text-civic-300">
              {h.headlineB}
              <svg
                viewBox="0 0 320 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full overflow-visible"
                aria-hidden="true"
              >
                <path
                  pathLength={1}
                  d="M4 10C90 3 210 3 316 9"
                  className="animate-civic-underline fill-none stroke-civic-500 stroke-[3.5] [stroke-dasharray:1] [stroke-dashoffset:1] [stroke-linecap:round] dark:stroke-civic-300"
                />
              </svg>
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {h.subtitle}
          </p>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3.5 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <span className="truncate">
              {h.promptPrefix}{' '}
              <strong className="font-semibold text-slate-900 dark:text-white">
                {typedText || '\u00A0'}
              </strong>
              <span
                className="animate-civic-caret ml-0.5 inline-block h-4 w-0.5 bg-civic-500 align-[-2px] dark:bg-civic-300"
                aria-hidden="true"
              />
              ?
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0 lg:flex-col">
          <button
            type="button"
            onClick={onReportClick}
            className="group relative inline-flex min-h-[48px] items-center justify-center gap-2 overflow-hidden rounded-xl bg-civic-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-600 focus:outline-none focus:ring-2 focus:ring-civic-500 focus:ring-offset-2 dark:bg-civic-400 dark:text-slate-950 dark:hover:bg-civic-300"
          >
            <span
              className="animate-civic-sweep pointer-events-none absolute inset-y-0 -left-[60%] w-[40%] skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent"
              aria-hidden="true"
            />
            <Camera className="relative h-5 w-5" />
            <span className="relative">{h.reportCta}</span>
            <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Compass className="h-4 w-4 text-civic-500 dark:text-civic-300" />
            <span>{h.exploreCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
