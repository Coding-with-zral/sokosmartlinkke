'use client';

import { localDemoWrites } from '@/lib/demoMode';

import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Share2,
  Star,
  Store,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface BusinessItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  categorySlug: string;
  categoryColor?: string;
  city?: string;
  county?: string;
  keywords?: string[];
  distance: number | null;
  rating: number;
  reviewCount: number;
  isOpenNow: boolean;
  isVerified: boolean;
  lat: number;
  lng: number;
  address: string;
  phone: string;
  photos?: Array<{ url: string; caption?: string }>;
  coverPhoto?: string;
  businessHours?: Record<string, { open: string; close: string }>;
}

interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string;
}

interface PlaceDetailDrawerProps {
  business: BusinessItem | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onReviewAdded: (businessId: string, rating: number, reviewCount: number) => void;
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function PlaceDetailDrawer({
  business,
  isSaved,
  onToggleSave,
  onClose,
  onReviewAdded,
}: PlaceDetailDrawerProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showAllHours, setShowAllHours] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setShowAllHours(false);
    setReviewError('');
    if (!business) return;
    let active = true;
    setLoadingReviews(true);
    api
      .getReviews(business.id)
      .then((data) => {
        if (active) setReviews(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [business]);

  if (!business) return null;

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${business.lat},${business.lng}`;
  const coverUrl = business.coverPhoto || business.photos?.[0]?.url || '';

  const handleShare = async () => {
    const shareText = `${business.name} — ${business.address} (${directionsUrl})`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError('Please add a brief note about your visit.');
      return;
    }
    setSubmitting(true);
    setReviewError('');
    try {
      const res = await api.addReview(business.id, {
        authorName: authorName.trim() || 'Local Visitor',
        rating,
        text: comment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      onReviewAdded(business.id, res.rating, res.reviewCount);
      setAuthorName('');
      setComment('');
      setRating(5);
    } catch (err: any) {
      setReviewError(err.message || 'Could not post review.');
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
        {/* Top image header */}
        <div className="relative h-56 bg-surface shrink-0 overflow-hidden">
          {coverUrl && !imgFailed ? (
            <img
              src={coverUrl}
              alt={business.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#EDF3EF] to-[#E2EAE4] flex flex-col items-center justify-center text-accent/70">
              <Store className="w-10 h-10 mb-2" />
              <span className="text-xs font-medium tracking-wide">{business.category}</span>
            </div>
          )}
          <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center hover:bg-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Copy address link"
                className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center hover:bg-surface transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-accent" /> : <Share2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(business.id)}
                aria-label={isSaved ? 'Remove bookmark' : 'Save place'}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  isSaved ? 'bg-accent text-white' : 'bg-white text-primary hover:bg-surface'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 flex-1">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted mb-1.5">
              <span>{business.category}</span>
              {business.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{business.city}</span>
                </>
              )}
              {business.isVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-accent font-medium inline-flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Verified
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-bold text-primary leading-tight">{business.name}</h2>
            <div className="flex items-center gap-2 mt-2 text-sm text-secondary tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-primary">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {business.rating > 0 ? business.rating.toFixed(1) : 'New'}
              </span>
              <span className="text-muted">({business.reviewCount} reviews)</span>
              <span aria-hidden="true" className="text-border">|</span>
              <span className={business.isOpenNow ? 'text-accent font-medium' : 'text-danger font-medium'}>
                {business.isOpenNow ? 'Open now' : 'Closed'}
              </span>
            </div>
            {business.description && (
              <p className="text-sm text-secondary leading-relaxed mt-3">{business.description}</p>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="btn-primary flex-1 inline-flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" /> Call
              </a>
            )}
            {localDemoWrites && <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary flex-1 inline-flex items-center justify-center gap-2"
            >
              <Navigation className="w-4 h-4" /> Directions
              <ExternalLink className="w-3 h-3 text-muted" />
            </a>}
          </div>

          {/* Practical info */}
          <div className="divide-y divide-border border-y border-border">
            <div className="py-3.5 flex items-start gap-3">
              <MapPin className="w-4 h-4 text-muted mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted">Address</p>
                <p className="text-sm text-primary mt-0.5">{business.address}</p>
                <p className="text-xs text-muted mt-0.5 tabular-nums">
                  {business.lat.toFixed(4)}, {business.lng.toFixed(4)}
                  {business.county ? ` · ${business.county} County` : ''}
                </p>
              </div>
            </div>

            {business.phone && (
              <div className="py-3.5 flex items-start gap-3">
                <Phone className="w-4 h-4 text-muted mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted">Phone</p>
                  <p className="text-sm text-primary mt-0.5 tabular-nums">{business.phone}</p>
                </div>
              </div>
            )}

            <div className="py-3.5 flex items-start gap-3">
              <Clock className="w-4 h-4 text-muted mt-0.5 shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted">Opening Hours</p>
                  <button
                    type="button"
                    onClick={() => setShowAllHours(!showAllHours)}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    {showAllHours ? 'Hide week' : 'View week'}
                  </button>
                </div>
                {!showAllHours ? (
                  <p className="text-sm text-primary mt-0.5 tabular-nums">
                    Mon–Fri: {business.businessHours?.monday?.open || '06:00'} –{' '}
                    {business.businessHours?.monday?.close || '18:00'}
                  </p>
                ) : (
                  <div className="mt-2 space-y-1">
                    {DAYS.map((day) => {
                      const slot = business.businessHours?.[day];
                      return (
                        <div key={day} className="flex justify-between text-xs tabular-nums">
                          <span className="capitalize text-secondary">{day}</span>
                          <span className="text-primary">
                            {slot ? `${slot.open} – ${slot.close}` : '06:00 – 18:00'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {business.keywords && business.keywords.length > 0 && (
            <div>
              <p className="text-xs text-muted mb-1.5">Common items & services</p>
              <p className="text-sm text-secondary capitalize">{business.keywords.join(' · ')}</p>
            </div>
          )}

          {/* Reviews */}
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-primary" />
              <h3 className="text-base font-bold text-primary">Community Reviews</h3>
              <span className="text-xs text-muted tabular-nums">({reviews.length})</span>
            </div>

            {localDemoWrites && <form onSubmit={handleReviewSubmit} className="bg-surface rounded-xl p-4 space-y-3 mb-5">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium text-secondary">Your rating</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5`}
                      className="p-0.5 focus-visible:outline-none"
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-border hover:text-amber-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (optional)"
                className="input"
              />
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share a tip on prices, peak hours, or stock..."
                className="input resize-none"
              />
              {reviewError && <p className="text-xs text-danger">{reviewError}</p>}
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2">
                {submitting ? 'Posting...' : 'Post Review'}
              </button>
            </form>}

            {loadingReviews ? (
              <p className="text-xs text-muted">Loading reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-muted">No sample reviews available.</p>
            ) : (
              <div className="divide-y divide-border">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-3.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-primary">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-secondary tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-secondary mt-1 leading-relaxed">{rev.text}</p>
                    <p className="text-[11px] text-muted mt-1">
                      {new Date(rev.createdAt).toLocaleDateString('en-KE', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
