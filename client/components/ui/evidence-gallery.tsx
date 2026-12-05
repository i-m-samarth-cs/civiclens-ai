import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EvidencePhotoItem {
  id: string;
  imageUrl: string;
  caption?: string;
  uploadedByLabel: string;
  createdAt: string;
}

interface EvidenceGalleryProps {
  items: EvidencePhotoItem[];
  title: string;
}

export function EvidenceGallery({ items, title }: EvidenceGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const safeItems = items.length > 0 ? items : [];
  const current = safeItems[activeIndex] || safeItems[0];

  const step = useCallback(
    (delta: number) => {
      if (safeItems.length === 0) return;
      setZoomed(false);
      setActiveIndex(
        (prev) => (prev + delta + safeItems.length) % safeItems.length
      );
    },
    [safeItems.length]
  );

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === 'ArrowRight') {
        step(1);
      } else if (e.key === 'ArrowLeft') {
        step(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, step]);

  if (!current) return null;

  return (
    <div className="space-y-3">
      {/* Primary interactive photo stage */}
      <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <button
          type="button"
          onClick={() => {
            setZoomed(false);
            setLightboxOpen(true);
          }}
          className="block w-full focus:outline-none focus:ring-2 focus:ring-civic-500"
          aria-label={`Inspect ${current.caption || 'evidence photograph'} in full screen`}
        >
          <img
            src={current.imageUrl}
            alt={current.caption || title}
            className="h-56 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] sm:h-64"
          />
          <span className="no-print absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <ZoomIn className="h-3.5 w-3.5" />
            Tap to zoom
          </span>
        </button>

        <div className="border-t border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
          <div className="font-medium text-slate-900">
            {current.caption || 'Evidence photograph'}
          </div>
          <div>
            By {current.uploadedByLabel} ·{' '}
            {new Date(current.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Thumbnail strip */}
      {safeItems.length > 1 && (
        <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
          {safeItems.map((ev, idx) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select evidence photo ${idx + 1}`}
              aria-current={idx === activeIndex}
              className={cn(
                'relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition',
                idx === activeIndex
                  ? 'border-civic-500 ring-2 ring-civic-500/30'
                  : 'border-slate-200 opacity-70 hover:opacity-100'
              )}
            >
              <img
                src={ev.imageUrl}
                alt={ev.caption || `Evidence ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Full-screen zoomable lightbox */}
      {lightboxOpen && (
        <div
          className="no-print fixed inset-0 z-[70] flex flex-col bg-slate-950/90 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Evidence photo inspector"
        >
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between pb-3 text-white">
            <div className="min-w-0 pr-3">
              <div className="truncate text-sm font-semibold">
                {current.caption || title}
              </div>
              <div className="text-xs text-slate-300">
                Photo {activeIndex + 1} of {safeItems.length} ·{' '}
                {current.uploadedByLabel}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4" />
                    Reset Zoom
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4" />
                    2.2x Zoom
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20"
                aria-label="Close photo inspector"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="relative mx-auto flex w-full max-w-4xl flex-1 items-center justify-center overflow-hidden rounded-xl bg-slate-900"
            onClick={() => setZoomed((z) => !z)}
            onPointerMove={(e) => {
              if (!zoomed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setOrigin({
                x: Math.max(0, Math.min(100, x)),
                y: Math.max(0, Math.min(100, y)),
              });
            }}
          >
            <img
              src={current.imageUrl}
              alt={current.caption || title}
              style={{
                transformOrigin: `${origin.x}% ${origin.y}%`,
                transform: zoomed ? 'scale(2.2)' : 'scale(1)',
              }}
              className={cn(
                'max-h-[75vh] w-auto max-w-full object-contain transition-transform duration-200',
                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
              )}
            />

            {safeItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-800"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-800"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
