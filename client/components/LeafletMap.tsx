import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { PriorityLevel, PublicCivicIssue } from '@shared/types';
import { PUNE_DEFAULT_COORDS } from '@shared/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { STRINGS } from '../lib/i18n';

function priorityColor(level: PriorityLevel, status: string): string {
  if (status === 'resolved') return '#15803D';
  switch (level) {
    case 'critical':
      return '#B91C1C';
    case 'high':
      return '#C2410C';
    case 'moderate':
      return '#B45309';
    default:
      return '#0B4F6C';
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface LeafletMapProps {
  issues?: PublicCivicIssue[];
  center?: { lat: number; lng: number };
  userLocation?: { lat: number; lng: number } | null;
  zoom?: number;
  heightClass?: string;
  onSelectIssue?: (issueId: string) => void;
  selectablePin?: { lat: number; lng: number } | null;
  onPinChange?: (lat: number, lng: number) => void;
}

export function LeafletMap({
  issues = [],
  center,
  userLocation = null,
  zoom = 13,
  heightClass = 'h-72 sm:h-96',
  onSelectIssue,
  selectablePin = null,
  onPinChange,
}: LeafletMapProps) {
  const { language } = useAuth();
  const { theme } = useTheme();
  const s = STRINGS[language];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pinMarkerRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelectIssue);
  const onPinChangeRef = useRef(onPinChange);

  onSelectRef.current = onSelectIssue;
  onPinChangeRef.current = onPinChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = center || selectablePin || PUNE_DEFAULT_COORDS;
    const map = L.map(containerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom,
      zoomControl: true,
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onPinChangeRef.current) {
        onPinChangeRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      pinMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tile provider with automatic fallback if OSM blocks a strict-privacy referrer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    const customUrl = import.meta.env.VITE_MAP_TILE_URL;
    const primaryUrl =
      customUrl ||
      (theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');

    const fallbackUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    let switchedToFallback = primaryUrl === fallbackUrl;

    const attachLayer = (url: string, attribution: string) => {
      const layer = L.tileLayer(url, {
        attribution,
        maxZoom: 19,
        crossOrigin: true,
      });

      layer.on('tileerror', () => {
        if (!switchedToFallback) {
          switchedToFallback = true;
          layer.remove();
          tileLayerRef.current = attachLayer(
            fallbackUrl,
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'
          );
        }
      });

      layer.addTo(map);
      return layer;
    };

    const primaryAttribution =
      primaryUrl.includes('openstreetmap.org')
        ? '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
        : '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>';

    tileLayerRef.current = attachLayer(primaryUrl, primaryAttribution);
  }, [theme]);

  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView([center.lat, center.lng], mapRef.current.getZoom());
    }
  }, [center]);

  useEffect(() => {
    const layerGroup = markersLayerRef.current;
    const map = mapRef.current;
    if (!layerGroup || !map) return;

    layerGroup.clearLayers();

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 7,
        fillColor: '#0B4F6C',
        color: '#FFFFFF',
        weight: 2.5,
        fillOpacity: 1,
      })
        .bindPopup('<strong>GPS</strong>')
        .addTo(layerGroup);
    }

    for (const iss of issues) {
      const color = priorityColor(iss.priority.level, iss.status);
      const marker = L.circleMarker([iss.location.lat, iss.location.lng], {
        radius: iss.priority.level === 'critical' ? 10 : 8,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 0.94,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'min-w-[200px] max-w-[240px] space-y-1.5 text-slate-900';
      popupEl.innerHTML = `
        <div class="text-xs font-semibold text-slate-500">${escapeHtml(
          s.priorities[iss.priority.level]
        )} · ${escapeHtml(s.statuses[iss.status])}</div>
        <div class="text-sm font-semibold leading-snug">${escapeHtml(iss.title)}</div>
        <div class="text-xs text-slate-600">${escapeHtml(iss.location.addressLabel)}</div>
        <div class="text-xs text-slate-600"><strong>${iss.supportCount}</strong> ${escapeHtml(
          s.report.supportsSuffix
        )} · <strong>${iss.priority.score}/100</strong></div>
      `;

      if (onSelectRef.current) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-1.5 w-full rounded bg-[#0B4F6C] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#083D54]';
        btn.textContent = s.card.details;
        btn.onclick = () => onSelectRef.current?.(iss.id);
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl);
      marker.addTo(layerGroup);
    }
  }, [issues, userLocation, s]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pinMarkerRef.current) {
      pinMarkerRef.current.remove();
      pinMarkerRef.current = null;
    }

    if (selectablePin) {
      pinMarkerRef.current = L.circleMarker(
        [selectablePin.lat, selectablePin.lng],
        {
          radius: 10,
          fillColor: '#0B4F6C',
          color: '#FFFFFF',
          weight: 3,
          fillOpacity: 1,
        }
      ).addTo(map);
    }
  }, [selectablePin]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 ${heightClass}`}
      aria-label="Civic issues map"
    />
  );
}
