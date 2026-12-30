'use client';

import { localDemoWrites } from '@/lib/demoMode';

import { useState } from 'react';
import {
  Bus,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Plus,
  Route,
  Star,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface MatatuRouteItem {
  id: string;
  routeNumber: string;
  saccoName: string;
  destination: string;
  estimatedFare: number;
  estimatedDuration: number;
  frequency?: string;
}

export interface MatatuStageItem {
  id: string;
  name: string;
  commonNames?: string[];
  cityName?: string;
  county?: string;
  stageType?: string;
  operatingHours?: string;
  crowdLevel?: string;
  facilities?: Record<string, boolean | undefined>;
  distance: number | null;
  lat: number;
  lng: number;
  address: string;
  safetyRating: number;
  routes: MatatuRouteItem[];
}

interface StageDetailDrawerProps {
  stage: MatatuStageItem | null;
  onClose: () => void;
  onRouteAdded: (stageId: string, route: MatatuRouteItem) => void;
}

export default function StageDetailDrawer({ stage, onClose, onRouteAdded }: StageDetailDrawerProps) {
  const [routeFilter, setRouteFilter] = useState('');
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [routeNumber, setRouteNumber] = useState('');
  const [destination, setDestination] = useState('');
  const [saccoName, setSaccoName] = useState('');
  const [fare, setFare] = useState('60');
  const [duration, setDuration] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!stage) return null;

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${stage.lat},${stage.lng}`;
  const filteredRoutes = (stage.routes || []).filter((r) => {
    if (!routeFilter.trim()) return true;
    const q = routeFilter.toLowerCase();
    return (
      r.destination.toLowerCase().includes(q) ||
      r.routeNumber.toLowerCase().includes(q) ||
      r.saccoName.toLowerCase().includes(q)
    );
  });

  const activeFacilities = Object.entries(stage.facilities || {})
    .filter(([, val]) => Boolean(val))
    .map(([key]) => key.charAt(0).toUpperCase() + key.slice(1));

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeNumber.trim() || !destination.trim()) {
      setError('Route number and destination are required.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const created = await api.addRoute({
        originStageId: stage.id,
        routeNumber: routeNumber.trim(),
        destination: destination.trim(),
        saccoName: saccoName.trim() || 'Local Sacco',
        estimatedFare: Number(fare) || 50,
        estimatedDuration: Number(duration) || 25,
      });
      onRouteAdded(stage.id, created);
      setRouteNumber('');
      setDestination('');
      setSaccoName('');
      setFare('60');
      setDuration('25');
      setShowAddRoute(false);
    } catch (err: any) {
      setError(err.message || 'Could not add route.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-lg bg-white h-full overflow-y-auto border-l border-border flex flex-col">
        <div className="relative h-48 bg-surface shrink-0 overflow-hidden">
          <img
            src="/images/nairobi_transit_stage.jpg"
            alt={stage.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stage details"
            className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center hover:bg-surface transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs text-white/85 capitalize">
              {stage.stageType || 'Stage'}
              {stage.cityName ? ` · ${stage.cityName}` : ''}
            </p>
            <h2 className="text-xl font-bold leading-tight mt-0.5">{stage.name}</h2>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <div className="flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-3 text-secondary tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-primary">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {stage.safetyRating?.toFixed(1) || '4.0'} safety
              </span>
              <span aria-hidden="true" className="text-border">|</span>
              <span className="capitalize">{stage.crowdLevel || 'medium'} crowd</span>
            </div>
            {localDemoWrites && <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary py-2 px-3 text-xs inline-flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" /> Directions
              <ExternalLink className="w-3 h-3 text-muted" />
            </a>}
          </div>

          <div className="divide-y divide-border border-y border-border text-sm">
            <div className="py-3 flex items-start gap-3">
              <MapPin className="w-4 h-4 text-muted mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted">Location</p>
                <p className="text-primary mt-0.5">{stage.address}</p>
              </div>
            </div>
            <div className="py-3 flex items-start gap-3">
              <Clock className="w-4 h-4 text-muted mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted">Operating Hours</p>
                <p className="text-primary mt-0.5 tabular-nums">{stage.operatingHours || '05:00 – 23:00'}</p>
              </div>
            </div>
            {activeFacilities.length > 0 && (
              <div className="py-3 flex items-start gap-3">
                <Bus className="w-4 h-4 text-muted mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted">Facilities</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-primary">
                    {activeFacilities.map((f) => (
                      <span key={f} className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-accent" /> {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Routes & fares */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-primary">Routes & Fares</h3>
              </div>
              {localDemoWrites && <button
                type="button"
                onClick={() => setShowAddRoute(!showAddRoute)}
                className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> {showAddRoute ? 'Cancel' : 'Add route'}
              </button>}
            </div>

            {localDemoWrites && showAddRoute && (
              <form onSubmit={handleAddRoute} className="bg-surface rounded-xl p-4 space-y-3 mb-4">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={routeNumber}
                    onChange={(e) => setRouteNumber(e.target.value)}
                    placeholder="Route No. (e.g. 105)"
                    className="input"
                  />
                  <input
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Destination (e.g. Kikuyu)"
                    className="input"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    value={saccoName}
                    onChange={(e) => setSaccoName(e.target.value)}
                    placeholder="SACCO"
                    className="input"
                  />
                  <input
                    type="number"
                    min="10"
                    value={fare}
                    onChange={(e) => setFare(e.target.value)}
                    placeholder="Fare (KES)"
                    className="input tabular-nums"
                  />
                  <input
                    type="number"
                    min="5"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="Mins"
                    className="input tabular-nums"
                  />
                </div>
                {error && <p className="text-xs text-danger">{error}</p>}
                <button type="submit" disabled={submitting} className="btn-primary w-full py-2">
                  {submitting ? 'Saving...' : 'Save Route'}
                </button>
              </form>
            )}

            {stage.routes && stage.routes.length > 2 && (
              <input
                type="text"
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                placeholder="Filter by destination, route number, or SACCO..."
                className="input mb-3"
              />
            )}

            {filteredRoutes.length === 0 ? (
              <p className="text-sm text-muted py-4">
                No routes recorded for this stage yet. Add one above to help commuters.
              </p>
            ) : (
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-surface border-b border-border text-xs text-muted">
                    <tr>
                      <th className="text-left px-3.5 py-2.5 font-medium">Route</th>
                      <th className="text-left px-3.5 py-2.5 font-medium">Destination</th>
                      <th className="text-left px-3.5 py-2.5 font-medium">SACCO</th>
                      <th className="text-right px-3.5 py-2.5 font-medium">Fare</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border tabular-nums">
                    {filteredRoutes.map((r) => (
                      <tr key={r.id} className="hover:bg-canvas">
                        <td className="px-3.5 py-2.5 font-semibold text-primary whitespace-nowrap">
                          {r.routeNumber}
                        </td>
                        <td className="px-3.5 py-2.5 text-primary">
                          <div>{r.destination}</div>
                          <div className="text-[11px] text-muted">{r.estimatedDuration} min</div>
                        </td>
                        <td className="px-3.5 py-2.5 text-secondary text-xs">{r.saccoName}</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-accent whitespace-nowrap">
                          KES {r.estimatedFare}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
