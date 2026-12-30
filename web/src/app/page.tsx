'use client';

import { localDemoWrites } from '@/lib/demoMode';

import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Bookmark,
  Bus,
  CheckCircle,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  Star,
  Store,
} from 'lucide-react';
import { api } from '@/lib/api';
import TopBar from '@/components/TopBar';
import GoogleMap from '@/components/GoogleMap';
import PlaceDetailDrawer, { BusinessItem } from '@/components/PlaceDetailDrawer';
import StageDetailDrawer, { MatatuRouteItem, MatatuStageItem } from '@/components/StageDetailDrawer';

interface CityOption {
  id: string;
  name: string;
  county: string;
  lat: number;
  lng: number;
  population: number;
}

const CATEGORIES = [
  { slug: 'all', name: 'All' },
  { slug: 'market', name: 'Markets' },
  { slug: 'shop', name: 'Shops' },
  { slug: 'food', name: 'Food' },
  { slug: 'service', name: 'Services' },
  { slug: 'hardware', name: 'Hardware' },
  { slug: 'electronics', name: 'Electronics' },
  { slug: 'beauty', name: 'Beauty' },
];

const SAVED_STORAGE_KEY = 'smart_soko_saved_ids';

function formatDistance(meters: number | null): string {
  if (meters === null || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

function BusinessCard({
  biz,
  isSaved,
  onOpen,
  onToggleSave,
}: {
  biz: BusinessItem;
  isSaved: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const coverUrl = biz.coverPhoto || biz.photos?.[0]?.url || '';
  const dist = formatDistance(biz.distance);

  return (
    <article
      onClick={onOpen}
      className="card overflow-hidden flex flex-col group focus-within:ring-2 focus-within:ring-accent"
    >
      <div className="relative aspect-[4/3] bg-surface overflow-hidden">
        {coverUrl && !imgFailed ? (
          <img
            src={coverUrl}
            alt={biz.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#F0F4F1] to-[#E5ECE7] flex flex-col items-center justify-center text-accent/65 px-4 text-center">
            <Store className="w-8 h-8 mb-1.5" />
            <span className="text-xs font-medium">{biz.category}</span>
          </div>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave();
          }}
          aria-label={isSaved ? `Remove ${biz.name} from saved` : `Save ${biz.name}`}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            isSaved
              ? 'bg-accent text-white'
              : 'bg-white/95 text-primary hover:bg-white'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-white' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">
            {biz.category}
            {biz.city ? ` · ${biz.city}` : ''}
          </span>
          {dist && <span className="tabular-nums whitespace-nowrap shrink-0">{dist}</span>}
        </div>

        <h3 className="text-base font-semibold text-primary mt-1 leading-snug line-clamp-1">
          {biz.name}
        </h3>

        <p className="text-xs text-secondary mt-1 line-clamp-2 leading-relaxed flex-1">
          {biz.description || biz.address}
        </p>

        <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs tabular-nums">
          <div className="flex items-center gap-1.5 text-secondary">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
            <span className="font-semibold text-primary">
              {biz.rating > 0 ? biz.rating.toFixed(1) : 'New'}
            </span>
            <span className="text-muted">({biz.reviewCount})</span>
            {biz.isVerified && (
              <>
                <span aria-hidden="true" className="text-border">·</span>
                <CheckCircle className="w-3 h-3 text-accent shrink-0" />
              </>
            )}
          </div>
          <span className={biz.isOpenNow ? 'text-accent font-medium' : 'text-danger font-medium'}>
            {biz.isOpenNow ? 'Open' : 'Closed'}
          </span>
        </div>
      </div>
    </article>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const initialViewParam = searchParams.get('view');

  const [activeSection, setActiveSection] = useState<'explore' | 'matatu' | 'saved'>(
    initialViewParam === 'matatu' ? 'matatu' : initialViewParam === 'saved' ? 'saved' : 'explore'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedCity, setSelectedCity] = useState('');
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'reviews'>('distance');
  const [showMap, setShowMap] = useState(false);

  const [cities, setCities] = useState<CityOption[]>([]);
  const [results, setResults] = useState<BusinessItem[]>([]);
  const [allBusinesses, setAllBusinesses] = useState<BusinessItem[]>([]);
  const [stages, setStages] = useState<MatatuStageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  const [userLocation, setUserLocation] = useState({ lat: -1.2921, lng: 36.8219 });
  const [locationLabel, setLocationLabel] = useState('All Kenya');

  const [selectedBusiness, setSelectedBusiness] = useState<BusinessItem | null>(null);
  const [selectedStage, setSelectedStage] = useState<MatatuStageItem | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    api
      .getCities()
      .then((data) => setCities(data.cities || []))
      .catch(() => setCities([]));
  }, []);

  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    setBackendError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (activeCategory !== 'all') params.set('category', activeCategory);
      if (selectedCity) params.set('city', selectedCity);
      if (openNowOnly) params.set('openNow', 'true');
      if (verifiedOnly) params.set('verified', 'true');
      params.set('sort', sortBy);
      params.set('lat', String(userLocation.lat));
      params.set('lng', String(userLocation.lng));
      params.set('radius', '50000');
      params.set('limit', '50');

      const data = await api.search(params.toString());
      setResults(data.results || []);
      if (
        !searchQuery.trim() &&
        activeCategory === 'all' &&
        !selectedCity &&
        !openNowOnly &&
        !verifiedOnly
      ) {
        setAllBusinesses(data.results || []);
      }
    } catch (err: any) {
      setBackendError(err.message || 'Could not load listings.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, activeCategory, selectedCity, openNowOnly, verifiedOnly, sortBy, userLocation]);

  const fetchStages = useCallback(async () => {
    setLoading(true);
    setBackendError('');
    try {
      const data = await api.nearbyStages(
        userLocation.lat,
        userLocation.lng,
        50000,
        searchQuery.trim() || undefined,
        selectedCity || undefined
      );
      setStages(data.results || []);
    } catch (err: any) {
      setBackendError(err.message || 'Could not load matatu stages.');
    } finally {
      setLoading(false);
    }
  }, [userLocation, searchQuery, selectedCity]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeSection === 'matatu') {
        fetchStages();
      } else {
        fetchBusinesses();
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [activeSection, fetchBusinesses, fetchStages]);

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    if (!cityName) {
      setLocationLabel('All Kenya');
      return;
    }
    const found = cities.find((c) => c.name === cityName);
    if (found) {
      setUserLocation({ lat: found.lat, lng: found.lng });
      setLocationLabel(`${found.name}, ${found.county}`);
    }
  };

  const handleLocate = () => {
    if (!localDemoWrites || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedCity('');
        setLocationLabel('Near your location');
      },
      () => {
        setLocationLabel('Nairobi (default)');
      }
    );
  };

  const handleReviewAdded = (businessId: string, rating: number, reviewCount: number) => {
    const update = (list: BusinessItem[]) =>
      list.map((b) => (b.id === businessId ? { ...b, rating, reviewCount } : b));
    setResults(update);
    setAllBusinesses(update);
    setSelectedBusiness((prev) =>
      prev && prev.id === businessId ? { ...prev, rating, reviewCount } : prev
    );
  };

  const handleRouteAdded = (stageId: string, route: MatatuRouteItem) => {
    setStages((prev) =>
      prev.map((s) => (s.id === stageId ? { ...s, routes: [...(s.routes || []), route] } : s))
    );
    setSelectedStage((prev) =>
      prev && prev.id === stageId ? { ...prev, routes: [...(prev.routes || []), route] } : prev
    );
  };

  const savedBusinesses = useMemo(() => {
    const pool = allBusinesses.length > 0 ? allBusinesses : results;
    return pool.filter((b) => savedIds.includes(b.id));
  }, [allBusinesses, results, savedIds]);

  const displayedBusinesses = activeSection === 'saved' ? savedBusinesses : results;

  const mapMarkers = useMemo(() => {
    if (activeSection === 'matatu') {
      return stages.map((s) => ({
        id: s.id,
        lat: s.lat,
        lng: s.lng,
        name: s.name,
        type: 'matatu-stage',
        subtitle: `${s.routes?.length || 0} routes · ${s.address}`,
      }));
    }
    return displayedBusinesses.map((b) => ({
      id: b.id,
      lat: b.lat,
      lng: b.lng,
      name: b.name,
      type: b.categorySlug,
      color: b.categoryColor,
      subtitle: `${b.category} · ${b.city || b.county || ''}`,
    }));
  }, [activeSection, stages, displayedBusinesses]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopBar activeSection={activeSection} onSelectSection={setActiveSection} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Split */}
        {activeSection === 'explore' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <div>
                <p className="text-xs font-medium text-accent tracking-wide">
                  Kenya Hyperlocal Directory
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-primary leading-[1.12] tracking-tight mt-2 [text-wrap:balance]">
                  Find markets, shops &amp; matatu stages near you
                </h1>
                <p className="text-sm sm:text-base text-secondary leading-relaxed mt-3 max-w-xl">
                  Search verified local markets, artisans, essential services, and matatu routes with estimated fares across 123 Kenyan cities and towns.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search mitumba, fish market, hardware, tea..."
                    className="input pl-10 py-3"
                  />
                </div>
                {localDemoWrites && <button
                  type="button"
                  onClick={handleLocate}
                  className="btn-secondary inline-flex items-center justify-center gap-2 py-3"
                >
                  <MapPin className="w-4 h-4 text-accent" />
                  Locate me
                </button>}
              </div>

              <div className="flex items-center gap-4 text-xs text-muted pt-1 tabular-nums">
                <span>123 Kenyan towns</span>
                <span aria-hidden="true">·</span>
                <span>{allBusinesses.length || results.length} active listings</span>
                <span aria-hidden="true">·</span>
                <span>{savedIds.length} saved</span>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-surface min-h-[240px] lg:min-h-[300px]">
              <img
                src="/images/kenya_market_hero.jpg"
                alt="Vibrant outdoor market street in Nairobi, Kenya"
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        )}

        {/* Section Header for Matatu / Saved */}
        {activeSection !== 'explore' && (
          <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
                {activeSection === 'matatu' ? 'Matatu Stages & Route Fares' : 'Saved Places'}
              </h1>
              <p className="text-sm text-secondary mt-1">
                {activeSection === 'matatu'
                  ? 'Explore major terminals, facilities, SACCO operators, and estimated fares across Kenya.'
                  : 'Bookmarks saved in this browser for quick access when planning a trip.'}
              </p>
            </div>
            {activeSection === 'matatu' && (
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stage, route no., or destination..."
                  className="input pl-10"
                />
              </div>
            )}
          </section>
        )}

        {/* Filter & View Toolbar */}
        {activeSection !== 'saved' && (
          <section className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Category Tabs (Explore only) */}
              {activeSection === 'explore' ? (
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => setActiveCategory(cat.slug)}
                      className={`chip ${activeCategory === cat.slug ? 'chip-active' : ''}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm font-medium text-secondary tabular-nums">
                  {stages.length} active stages in {locationLabel}
                </p>
              )}

              {/* Controls cluster */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <select
                  aria-label="Filter by city"
                  value={selectedCity}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="input w-auto py-2 pr-8 text-xs font-medium"
                >
                  <option value="">All Kenya ({cities.length} towns)</option>
                  {cities.slice(0, 40).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} ({c.county})
                    </option>
                  ))}
                </select>

                {activeSection === 'explore' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setOpenNowOnly(!openNowOnly)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        openNowOnly
                          ? 'bg-accent text-white border-accent'
                          : 'bg-white text-secondary border-border hover:bg-surface'
                      }`}
                    >
                      Open now
                    </button>
                    <button
                      type="button"
                      onClick={() => setVerifiedOnly(!verifiedOnly)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        verifiedOnly
                          ? 'bg-accent text-white border-accent'
                          : 'bg-white text-secondary border-border hover:bg-surface'
                      }`}
                    >
                      Verified
                    </button>
                    <select
                      aria-label="Sort results"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'distance' | 'rating' | 'reviews')}
                      className="input w-auto py-2 pr-8 text-xs font-medium"
                    >
                      <option value="distance">Sort: Nearest</option>
                      <option value="rating">Sort: Top rated</option>
                      <option value="reviews">Sort: Most reviewed</option>
                    </select>
                  </>
                )}

                <div className="flex items-center bg-surface p-1 rounded-lg border border-border">
                  <button
                    type="button"
                    onClick={() => setShowMap(false)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                      !showMap ? 'bg-white text-primary shadow-sm' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMap(true)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                      showMap ? 'bg-white text-primary shadow-sm' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" /> Map
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Map View */}
        {showMap && activeSection !== 'saved' && (
          <GoogleMap
            center={userLocation}
            markers={mapMarkers}
            onMarkerClick={(m) => {
              if (activeSection === 'matatu') {
                const st = stages.find((s) => s.id === m.id);
                if (st) setSelectedStage(st);
              } else {
                const biz = displayedBusinesses.find((b) => b.id === m.id);
                if (biz) setSelectedBusiness(biz);
              }
            }}
          />
        )}

        {/* Error state */}
        {backendError && (
          <div className="bg-red-50 border border-red-200 text-danger text-sm rounded-xl px-4 py-3">
            {backendError}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-white border border-border rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-surface" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-surface rounded w-1/3" />
                  <div className="h-4 bg-surface rounded w-3/4" />
                  <div className="h-3 bg-surface rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Businesses Grid (Explore & Saved) */}
        {!loading && activeSection !== 'matatu' && (
          <>
            {displayedBusinesses.length === 0 ? (
              <div className="text-center py-16 border border-border bg-white rounded-xl">
                <Search className="w-8 h-8 text-muted mx-auto mb-3 opacity-50" />
                <p className="text-base font-semibold text-primary">
                  {activeSection === 'saved' ? 'No saved places yet' : 'No matching places found'}
                </p>
                <p className="text-sm text-muted mt-1 max-w-sm mx-auto">
                  {activeSection === 'saved'
                    ? 'Tap the bookmark icon on any market or shop to save it for later.'
                    : 'Try clearing a filter, switching cities, or searching a broader term.'}
                </p>
                {activeSection === 'saved' ? (
                  <button
                    type="button"
                    onClick={() => setActiveSection('explore')}
                    className="btn-primary mt-5"
                  >
                    Browse listings
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setSelectedCity('');
                      setOpenNowOnly(false);
                      setVerifiedOnly(false);
                    }}
                    className="btn-secondary mt-5"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedBusinesses.map((biz) => (
                  <BusinessCard
                    key={biz.id}
                    biz={biz}
                    isSaved={savedIds.includes(biz.id)}
                    onOpen={() => setSelectedBusiness(biz)}
                    onToggleSave={() => toggleSave(biz.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Matatu Stages Grid */}
        {!loading && activeSection === 'matatu' && (
          <>
            {stages.length === 0 ? (
              <div className="text-center py-16 border border-border bg-white rounded-xl">
                <Bus className="w-8 h-8 text-muted mx-auto mb-3 opacity-50" />
                <p className="text-base font-semibold text-primary">No stages matched your search</p>
                <p className="text-sm text-muted mt-1">
                  Try another town to explore the illustrative routes.
                </p>
                {localDemoWrites && <Link href="/submit?type=stage" className="btn-primary inline-block mt-5">
                  Submit a stage
                </Link>}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stages.map((stage) => (
                  <article
                    key={stage.id}
                    onClick={() => setSelectedStage(stage)}
                    className="card p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span className="capitalize">
                          {stage.stageType || 'Stage'}
                          {stage.cityName ? ` · ${stage.cityName}` : ''}
                        </span>
                        {stage.distance !== null && (
                          <span className="tabular-nums">{formatDistance(stage.distance)}</span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-primary mt-1">{stage.name}</h3>
                      <p className="text-xs text-secondary mt-1">{stage.address}</p>

                      <div className="flex items-center gap-3 mt-3 text-xs text-secondary tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold text-primary">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {stage.safetyRating?.toFixed(1) || '4.0'} safety
                        </span>
                        <span aria-hidden="true" className="text-border">·</span>
                        <span>{stage.routes?.length || 0} routes</span>
                      </div>
                    </div>

                    {stage.routes && stage.routes.length > 0 && (
                      <div className="border-t border-border pt-3 space-y-1.5 text-xs tabular-nums">
                        {stage.routes.slice(0, 3).map((r) => (
                          <div key={r.id} className="flex items-center justify-between gap-2">
                            <span className="text-primary truncate">
                              <strong>{r.routeNumber}</strong> → {r.destination}
                            </span>
                            <span className="text-accent font-medium shrink-0">
                              KES {r.estimatedFare}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-border bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>Smart Soko — Local markets, shops, and matatu routes across Kenya.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveSection('explore')}
              className="hover:text-primary transition-colors"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('matatu')}
              className="hover:text-primary transition-colors"
            >
              Matatu Stages
            </button>
            {localDemoWrites && <Link href="/submit" className="hover:text-primary transition-colors">
              Add Listing
            </Link>}
            {localDemoWrites && <Link href="/admin" className="hover:text-primary transition-colors">
              Moderation
            </Link>}
          </div>
        </div>
      </footer>

      <PlaceDetailDrawer
        business={selectedBusiness}
        isSaved={selectedBusiness ? savedIds.includes(selectedBusiness.id) : false}
        onToggleSave={toggleSave}
        onClose={() => setSelectedBusiness(null)}
        onReviewAdded={handleReviewAdded}
      />

      <StageDetailDrawer
        stage={selectedStage}
        onClose={() => setSelectedStage(null)}
        onRouteAdded={handleRouteAdded}
      />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-muted">
          Loading Smart Soko...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
