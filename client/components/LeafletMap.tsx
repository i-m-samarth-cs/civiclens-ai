import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { PriorityLevel, PublicCivicIssue } from '@shared/types';
import { PUNE_DEFAULT_COORDS, PRIORITY_LABELS, STATUS_LABELS } from '@shared/constants';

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
      return '#0F5C6E';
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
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

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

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
      markersLayerRef.current = null;
      pinMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center when explicit center updates
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView([center.lat, center.lng], mapRef.current.getZoom());
    }
  }, [center]);

  // Render issue markers and optional user location
  useEffect(() => {
    const layerGroup = markersLayerRef.current;
    const map = mapRef.current;
    if (!layerGroup || !map) return;

    layerGroup.clearLayers();

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 7,
        fillColor: '#2563EB',
        color: '#FFFFFF',
        weight: 2.5,
        fillOpacity: 1,
      })
        .bindPopup('<strong>Your current location</strong>')
        .addTo(layerGroup);
    }

    for (const iss of issues) {
      const color = priorityColor(iss.priority.level, iss.status);
      const marker = L.circleMarker([iss.location.lat, iss.location.lng], {
        radius: iss.priority.level === 'critical' ? 10 : 8,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 0.92,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'min-w-[200px] max-w-[240px] space-y-1.5 text-slate-900';
      popupEl.innerHTML = `
        <div class="text-xs font-semibold text-slate-500">${escapeHtml(
          PRIORITY_LABELS[iss.priority.level]
        )} · ${escapeHtml(STATUS_LABELS[iss.status])}</div>
        <div class="text-sm font-semibold leading-snug">${escapeHtml(iss.title)}</div>
        <div class="text-xs text-slate-600">${escapeHtml(iss.location.addressLabel)}</div>
        <div class="text-xs text-slate-600">Supports: <strong>${iss.supportCount}</strong> · Priority: <strong>${iss.priority.score}/100</strong></div>
      `;

      if (onSelectRef.current) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-1.5 w-full rounded bg-[#0F5C6E] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#093B47]';
        btn.textContent = 'Open Details';
        btn.onclick = () => onSelectRef.current?.(iss.id);
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl);
      marker.addTo(layerGroup);
    }
  }, [issues, userLocation]);

  // Render selectable manual pin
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
          fillColor: '#0F5C6E',
          color: '#FFFFFF',
          weight: 3,
          fillOpacity: 1,
        }
      )
        .bindPopup('Selected issue location')
        .addTo(map);
    }
  }, [selectablePin]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass}`}
      aria-label="Interactive civic issues map"
    />
  );
}
