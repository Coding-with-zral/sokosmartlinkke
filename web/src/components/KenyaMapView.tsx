'use client';

import { useMemo, useState } from 'react';
import { Bus, MapPin, Navigation, Store } from 'lucide-react';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  name: string;
  type?: string;
  color?: string;
  subtitle?: string;
}

interface KenyaMapViewProps {
  center?: { lat: number; lng: number };
  markers: MapMarker[];
  className?: string;
  onMarkerClick?: (marker: MapMarker) => void;
}

const REGIONS = {
  all: { label: 'All Kenya', minLat: -4.9, maxLat: 4.8, minLng: 33.7, maxLng: 42.1 },
  nairobi: { label: 'Nairobi', minLat: -1.36, maxLat: -1.21, minLng: 36.73, maxLng: 36.91 },
  rift: { label: 'Rift & West', minLat: -0.9, maxLat: 1.3, minLng: 34.4, maxLng: 36.5 },
  coast: { label: 'Coast', minLat: -4.25, maxLat: -2.9, minLng: 39.2, maxLng: 40.5 },
} as const;

type RegionKey = keyof typeof REGIONS;

const REFERENCE_TOWNS = [
  { name: 'Nairobi', lat: -1.2921, lng: 36.8219 },
  { name: 'Mombasa', lat: -4.0435, lng: 39.6682 },
  { name: 'Kisumu', lat: -0.1022, lng: 34.7617 },
  { name: 'Nakuru', lat: -0.3031, lng: 36.08 },
  { name: 'Eldoret', lat: 0.5143, lng: 35.2698 },
  { name: 'Garissa', lat: -0.4536, lng: 39.6401 },
  { name: 'Lodwar', lat: 3.1167, lng: 35.598 },
  { name: 'Malindi', lat: -3.2176, lng: 40.1191 },
  { name: 'Meru', lat: 0.0463, lng: 37.6559 },
  { name: 'Moyale', lat: 3.5266, lng: 39.0561 },
];

// Simplified Kenya border polygon (lat, lng)
const KENYA_OUTLINE: Array<[number, number]> = [
  [3.52, 34.0],
  [4.6, 35.9],
  [4.2, 39.0],
  [3.9, 41.8],
  [1.9, 41.1],
  [-0.5, 41.6],
  [-1.7, 41.5],
  [-3.2, 40.15],
  [-4.05, 39.67],
  [-4.68, 39.2],
  [-3.05, 37.6],
  [-1.55, 36.0],
  [-1.0, 34.0],
  [0.2, 33.9],
  [1.8, 34.8],
  [3.52, 34.0],
];

const VIEW_W = 800;
const VIEW_H = 440;
const PAD = 32;

export default function KenyaMapView({
  markers,
  className = '',
  onMarkerClick,
}: KenyaMapViewProps) {
  const [region, setRegion] = useState<RegionKey>('all');
  const [activeMarker, setActiveMarker] = useState<MapMarker | null>(null);

  const bounds = REGIONS[region];

  const project = useMemo(() => {
    const lonSpan = bounds.maxLng - bounds.minLng;
    const latSpan = bounds.maxLat - bounds.minLat;
    return (lat: number, lng: number) => {
      const x = PAD + ((lng - bounds.minLng) / lonSpan) * (VIEW_W - PAD * 2);
      const y = PAD + ((bounds.maxLat - lat) / latSpan) * (VIEW_H - PAD * 2);
      return { x, y };
    };
  }, [bounds]);

  const outlinePath = useMemo(() => {
    return (
      KENYA_OUTLINE.map(([lat, lng], i) => {
        const { x, y } = project(lat, lng);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, [project]);

  const visibleMarkers = useMemo(() => {
    return markers.filter(
      (m) =>
        m.lat >= bounds.minLat &&
        m.lat <= bounds.maxLat &&
        m.lng >= bounds.minLng &&
        m.lng <= bounds.maxLng
    );
  }, [markers, bounds]);

  return (
    <div className={`relative bg-[#EDF2EE] rounded-xl overflow-hidden border border-border ${className}`}>
      {/* Region selector toolbar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/95 border-b border-border flex-wrap">
        <div className="flex items-center gap-1 bg-surface p-1 rounded-lg">
          {(Object.keys(REGIONS) as RegionKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setRegion(key);
                setActiveMarker(null);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                region === key
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {REGIONS[key].label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted tabular-nums">
          {visibleMarkers.length} pinned in {REGIONS[region].label}
        </span>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative w-full h-[360px] sm:h-[400px]">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-full select-none"
          role="img"
          aria-label="Interactive map of Smart Soko locations in Kenya"
        >
          {/* Subtle coordinate grid */}
          {[0.2, 0.4, 0.6, 0.8].map((t) => (
            <g key={t} opacity="0.35">
              <line
                x1={VIEW_W * t}
                y1={0}
                x2={VIEW_W * t}
                y2={VIEW_H}
                stroke="#C5CEC7"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              <line
                x1={0}
                y1={VIEW_H * t}
                x2={VIEW_W}
                y2={VIEW_H * t}
                stroke="#C5CEC7"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            </g>
          ))}

          {/* Kenya landmass */}
          <path
            d={outlinePath}
            fill="#FBFBF9"
            stroke="#9BA89E"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Equator subtle reference line */}
          {bounds.minLat < 0 && bounds.maxLat > 0 && (
            <g opacity="0.45">
              <line
                x1={0}
                y1={project(0, bounds.minLng).y}
                x2={VIEW_W}
                y2={project(0, bounds.maxLng).y}
                stroke="#0F5132"
                strokeWidth="0.75"
                strokeDasharray="6 6"
              />
              <text
                x={12}
                y={project(0, bounds.minLng).y - 5}
                fill="#0F5132"
                fontSize="10"
                fontFamily="sans-serif"
              >
                Equator 0°
              </text>
            </g>
          )}

          {/* Reference city labels */}
          {REFERENCE_TOWNS.map((town) => {
            if (
              town.lat < bounds.minLat ||
              town.lat > bounds.maxLat ||
              town.lng < bounds.minLng ||
              town.lng > bounds.maxLng
            ) {
              return null;
            }
            const { x, y } = project(town.lat, town.lng);
            return (
              <g key={town.name}>
                <circle cx={x} cy={y} r={2} fill="#8D9990" />
                <text
                  x={x + 6}
                  y={y + 3}
                  fill="#5C6660"
                  fontSize="10"
                  fontWeight="500"
                  fontFamily="sans-serif"
                >
                  {town.name}
                </text>
              </g>
            );
          })}

          {/* Directory markers */}
          {visibleMarkers.map((m) => {
            const { x, y } = project(m.lat, m.lng);
            const isStage = m.type === 'matatu-stage';
            const isSelected = activeMarker?.id === m.id;
            const fill = m.color || (isStage ? '#166534' : '#0F5132');
            return (
              <g
                key={m.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => {
                  setActiveMarker(m);
                  onMarkerClick?.(m);
                }}
              >
                {isSelected && (
                  <circle r={13} fill={fill} fillOpacity={0.2} />
                )}
                <circle
                  r={isSelected ? 7.5 : 5.5}
                  fill={isStage ? '#141413' : fill}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-3 left-3 bg-white/95 border border-border rounded-lg px-3 py-1.5 flex items-center gap-4 text-[11px] text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
            Markets & Shops
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
            Matatu Stages
          </span>
        </div>

        {/* Selected Marker Preview Card */}
        {activeMarker && (
          <div className="absolute bottom-3 right-3 max-w-[260px] bg-white border border-border rounded-xl p-3.5 shadow-sm">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                {activeMarker.type === 'matatu-stage' ? (
                  <Bus className="w-4 h-4" />
                ) : (
                  <Store className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-primary truncate">{activeMarker.name}</p>
                {activeMarker.subtitle && (
                  <p className="text-xs text-muted truncate mt-0.5">{activeMarker.subtitle}</p>
                )}
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onMarkerClick?.(activeMarker)}
                    className="font-semibold text-accent hover:underline"
                  >
                    View details
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${activeMarker.lat},${activeMarker.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-secondary hover:text-primary inline-flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" /> Directions
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {visibleMarkers.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-white/95 border border-border rounded-lg px-4 py-2 text-xs text-muted flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" />
              No listings in this region yet
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
