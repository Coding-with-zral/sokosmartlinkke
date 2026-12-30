'use client';

import { localDemoWrites } from '@/lib/demoMode';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Bus, CheckCircle, Navigation, Send, Store } from 'lucide-react';
import { api } from '@/lib/api';
import TopBar from '@/components/TopBar';
import PlacesAutocomplete from '@/components/PlacesAutocomplete';

interface CityOption {
  id: string;
  name: string;
  county: string;
  lat: number;
  lng: number;
}

const BUSINESS_CATEGORIES = [
  { slug: 'market', name: 'Market' },
  { slug: 'shop', name: 'Shop' },
  { slug: 'food', name: 'Food & Dining' },
  { slug: 'service', name: 'Services' },
  { slug: 'hardware', name: 'Hardware' },
  { slug: 'electronics', name: 'Electronics' },
  { slug: 'beauty', name: 'Beauty' },
  { slug: 'health', name: 'Health' },
  { slug: 'education', name: 'Education' },
];

function SubmitContent() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type') === 'stage' ? 'stage' : 'business';

  const [submissionKind, setSubmissionKind] = useState<'business' | 'stage'>(initialType);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [submittedName, setSubmittedName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [bizForm, setBizForm] = useState({
    name: '',
    categorySlug: 'market',
    description: '',
    city: 'Nairobi',
    county: 'Nairobi',
    address: '',
    phonePrimary: '',
    keywords: '',
    lat: '-1.2921',
    lng: '36.8219',
    submittedByName: '',
  });

  const [stageForm, setStageForm] = useState({
    name: '',
    commonNames: '',
    city: 'Nairobi',
    county: 'Nairobi',
    address: '',
    lat: '-1.2921',
    lng: '36.8219',
    stageType: 'stage',
    operatingHours: '05:00-23:00',
    facilities: { shelter: false, lighting: false, security: false, toilet: false },
    submittedByName: '',
  });

  useEffect(() => {
    api
      .getCities()
      .then((data) => setCities(data.cities || []))
      .catch(() => setCities([]));
  }, []);

  const handleCitySelect = (cityName: string, kind: 'business' | 'stage') => {
    const found = cities.find((c) => c.name === cityName);
    if (!found) return;
    if (kind === 'business') {
      setBizForm((prev) => ({
        ...prev,
        city: found.name,
        county: found.county,
        lat: found.lat.toFixed(4),
        lng: found.lng.toFixed(4),
      }));
    } else {
      setStageForm((prev) => ({
        ...prev,
        city: found.name,
        county: found.county,
        lat: found.lat.toFixed(4),
        lng: found.lng.toFixed(4),
      }));
    }
  };

  const handleLocate = (kind: 'business' | 'stage') => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      if (kind === 'business') {
        setBizForm((prev) => ({ ...prev, lat, lng }));
      } else {
        setStageForm((prev) => ({ ...prev, lat, lng }));
      }
    });
  };

  const handleBusinessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.submitBusiness({
        ...bizForm,
        lat: parseFloat(bizForm.lat),
        lng: parseFloat(bizForm.lng),
        keywords: bizForm.keywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSubmittedName(bizForm.name);
    } catch (err: any) {
      setError(err.message || 'Could not submit business.');
    } finally {
      setLoading(false);
    }
  };

  const handleStageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.submitStage({
        ...stageForm,
        lat: parseFloat(stageForm.lat),
        lng: parseFloat(stageForm.lng),
        commonNames: stageForm.commonNames
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSubmittedName(stageForm.name);
    } catch (err: any) {
      setError(err.message || 'Could not submit stage.');
    } finally {
      setLoading(false);
    }
  };

  if (submittedName) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col">
        <TopBar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-border rounded-2xl p-8 max-w-md w-full text-center space-y-4">
            <div className="w-14 h-14 bg-accent-soft rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-7 h-7 text-accent" />
            </div>
            <h1 className="text-xl font-bold text-primary">Listing Submitted</h1>
            <p className="text-sm text-secondary leading-relaxed">
              <strong>{submittedName}</strong> is now in the moderation queue. You can review and approve it right away on the Moderation page.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link href="/admin" className="btn-primary flex-1 text-center">
                Open Moderation
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedName('');
                  setBizForm((p) => ({ ...p, name: '', description: '', address: '', phonePrimary: '', keywords: '' }));
                  setStageForm((p) => ({ ...p, name: '', commonNames: '', address: '' }));
                }}
                className="btn-secondary flex-1"
              >
                Submit Another
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopBar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-primary mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to directory
        </Link>

        <div className="bg-white border border-border rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-primary">Add to Smart Soko</h1>
            <p className="text-sm text-secondary mt-1">
              Submit a local market, shop, or matatu stage to help keep Kenya&apos;s directory up to date.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border w-fit">
            <button
              type="button"
              onClick={() => {
                setSubmissionKind('business');
                setError('');
              }}
              className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                submissionKind === 'business'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              <Store className="w-3.5 h-3.5" /> Local Business
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmissionKind('stage');
                setError('');
              }}
              className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                submissionKind === 'stage'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              <Bus className="w-3.5 h-3.5" /> Matatu Stage
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-danger text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          {submissionKind === 'business' ? (
            <form onSubmit={handleBusinessSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Business or Market Name</label>
                  <input
                    required
                    value={bizForm.name}
                    onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                    className="input"
                    placeholder="e.g., Kibuye Fresh Market"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Category</label>
                  <select
                    value={bizForm.categorySlug}
                    onChange={(e) => setBizForm({ ...bizForm, categorySlug: e.target.value })}
                    className="input"
                  >
                    {BUSINESS_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-secondary block mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={bizForm.description}
                  onChange={(e) => setBizForm({ ...bizForm, description: e.target.value })}
                  className="input resize-none"
                  placeholder="What do shoppers find here? Mention best days or specialties."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">City / Town</label>
                  <select
                    value={bizForm.city}
                    onChange={(e) => handleCitySelect(e.target.value, 'business')}
                    className="input"
                  >
                    {cities.slice(0, 60).map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.county})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Phone Number</label>
                  <input
                    value={bizForm.phonePrimary}
                    onChange={(e) => setBizForm({ ...bizForm, phonePrimary: e.target.value })}
                    className="input"
                    placeholder="+254712345678"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-secondary block mb-1.5">Street Address / Landmark</label>
                <input
                  required
                  value={bizForm.address}
                  onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                  className="input"
                  placeholder="Street, estate, or nearby landmark"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={bizForm.lat}
                    onChange={(e) => setBizForm({ ...bizForm, lat: e.target.value })}
                    className="input tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={bizForm.lng}
                    onChange={(e) => setBizForm({ ...bizForm, lng: e.target.value })}
                    className="input tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLocate('business')}
                className="btn-secondary w-full text-xs inline-flex items-center justify-center gap-2"
              >
                <Navigation className="w-3.5 h-3.5 text-accent" /> Use my current location
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Keywords (comma separated)</label>
                  <input
                    value={bizForm.keywords}
                    onChange={(e) => setBizForm({ ...bizForm, keywords: e.target.value })}
                    className="input"
                    placeholder="produce, wholesale, honey"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Your Name (optional)</label>
                  <input
                    value={bizForm.submittedByName}
                    onChange={(e) => setBizForm({ ...bizForm, submittedByName: e.target.value })}
                    className="input"
                    placeholder="e.g., Jane M."
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 inline-flex items-center justify-center gap-2">
                <Send className="w-4 h-4" />
                {loading ? 'Submitting...' : 'Submit Business for Review'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStageSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-secondary block mb-1.5">Stage Name</label>
                <input
                  required
                  value={stageForm.name}
                  onChange={(e) => setStageForm({ ...stageForm, name: e.target.value })}
                  className="input"
                  placeholder="e.g., Odeon Cinema Stage"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-secondary block mb-1.5">Search Location</label>
                <PlacesAutocomplete
                  onSelect={(place) => {
                    setStageForm((prev) => ({
                      ...prev,
                      lat: place.lat.toFixed(4),
                      lng: place.lng.toFixed(4),
                      address: place.address || prev.address,
                    }));
                  }}
                  placeholder="Search a town or existing stage..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Common Names</label>
                  <input
                    value={stageForm.commonNames}
                    onChange={(e) => setStageForm({ ...stageForm, commonNames: e.target.value })}
                    className="input"
                    placeholder="e.g., Odeon, CBD Stage"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">City / Town</label>
                  <select
                    value={stageForm.city}
                    onChange={(e) => handleCitySelect(e.target.value, 'stage')}
                    className="input"
                  >
                    {cities.slice(0, 60).map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.county})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Latitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={stageForm.lat}
                    onChange={(e) => setStageForm({ ...stageForm, lat: e.target.value })}
                    className="input tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Longitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={stageForm.lng}
                    onChange={(e) => setStageForm({ ...stageForm, lng: e.target.value })}
                    className="input tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLocate('stage')}
                className="btn-secondary w-full text-xs inline-flex items-center justify-center gap-2"
              >
                <Navigation className="w-3.5 h-3.5 text-accent" /> Use my current location
              </button>

              <div>
                <label className="text-xs font-medium text-secondary block mb-1.5">Street Address / Landmark</label>
                <input
                  value={stageForm.address}
                  onChange={(e) => setStageForm({ ...stageForm, address: e.target.value })}
                  className="input"
                  placeholder="Street, junction, or landmark"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Stage Type</label>
                  <select
                    value={stageForm.stageType}
                    onChange={(e) => setStageForm({ ...stageForm, stageType: e.target.value })}
                    className="input"
                  >
                    <option value="stage">Stage (Regular stop)</option>
                    <option value="terminal">Terminal (Major hub)</option>
                    <option value="stop">Stop (Roadside pickup)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-secondary block mb-1.5">Operating Hours</label>
                  <input
                    value={stageForm.operatingHours}
                    onChange={(e) => setStageForm({ ...stageForm, operatingHours: e.target.value })}
                    className="input tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-secondary block mb-2">Facilities Available</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(stageForm.facilities).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setStageForm({
                          ...stageForm,
                          facilities: { ...stageForm.facilities, [key]: !val },
                        })
                      }
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        val
                          ? 'bg-accent text-white border-accent'
                          : 'bg-white text-secondary border-border hover:bg-surface'
                      }`}
                    >
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 inline-flex items-center justify-center gap-2">
                <Send className="w-4 h-4" />
                {loading ? 'Submitting...' : 'Submit Stage for Review'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function SubmitPage() {
  if (!localDemoWrites) return <><TopBar /><main className="max-w-3xl mx-auto px-6 py-16"><h1 className="text-2xl font-bold">Submissions are disabled</h1><p className="mt-4">This is a read-only sample-data demo. Do not submit your personal information.</p><Link href="/" className="inline-block mt-4 underline">Back to Explore</Link></main></>;
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-muted">
          Loading form...
        </div>
      }
    >
      <SubmitContent />
    </Suspense>
  );
}
