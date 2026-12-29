const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

async function fetchAPI<T = any>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  search: (params: string) => fetchAPI(`/api/v1/search?${params}`),
  autocomplete: (q: string) => fetchAPI(`/api/v1/search/autocomplete?q=${encodeURIComponent(q)}`),
  getCategories: () => fetchAPI('/api/v1/categories'),
  nearbyBusinesses: (lat: number, lng: number, radius?: number) =>
    fetchAPI(`/api/v1/businesses/nearby?lat=${lat}&lng=${lng}&radius=${radius || 50000}`),
  getBusiness: (id: string) => fetchAPI(`/api/v1/businesses/${id}`),
  getReviews: (businessId: string) => fetchAPI(`/api/v1/businesses/${businessId}/reviews`),
  addReview: (businessId: string, data: { authorName: string; rating: number; text: string }) =>
    fetchAPI(`/api/v1/businesses/${businessId}/reviews`, { method: 'POST', body: JSON.stringify(data) }),
  submitBusiness: (data: any) =>
    fetchAPI('/api/v1/businesses', { method: 'POST', body: JSON.stringify(data) }),
  nearbyStages: (lat?: number, lng?: number, radius?: number, q?: string, city?: string) => {
    const sp = new URLSearchParams();
    if (typeof lat === 'number' && !Number.isNaN(lat)) sp.set('lat', String(lat));
    if (typeof lng === 'number' && !Number.isNaN(lng)) sp.set('lng', String(lng));
    if (radius) sp.set('radius', String(radius));
    if (q) sp.set('q', q);
    if (city) sp.set('city', city);
    return fetchAPI(`/api/v1/matatu/stages/nearby?${sp.toString()}`);
  },
  getStage: (id: string) => fetchAPI(`/api/v1/matatu/stages/${id}`),
  addRoute: (data: {
    originStageId: string;
    routeNumber: string;
    destination: string;
    saccoName: string;
    estimatedFare: number;
    estimatedDuration: number;
    frequency?: string;
  }) => fetchAPI('/api/v1/matatu/routes', { method: 'POST', body: JSON.stringify(data) }),
  getCities: (search?: string) =>
    fetchAPI(`/api/v1/cities?limit=150${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  submitStage: (data: any) => fetchAPI('/api/v1/matatu/stages', { method: 'POST', body: JSON.stringify(data) }),
  submitData: (data: any) => fetchAPI('/api/v1/submissions', { method: 'POST', body: JSON.stringify(data) }),
  adminDashboard: () => fetchAPI('/api/v1/admin/dashboard'),
  adminSubmissions: (status = 'all') => fetchAPI(`/api/v1/admin/submissions?status=${status}`),
  adminApproveSubmission: (id: string) =>
    fetchAPI(`/api/v1/admin/submissions/${id}/approve`, { method: 'POST', body: JSON.stringify({}) }),
  adminRejectSubmission: (id: string) =>
    fetchAPI(`/api/v1/admin/submissions/${id}/reject`, { method: 'POST', body: JSON.stringify({}) }),
  adminBusinesses: (status = 'all') => fetchAPI(`/api/v1/admin/businesses?status=${status}`),
  adminSetBusinessStatus: (id: string, status: string) =>
    fetchAPI(`/api/v1/admin/businesses/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  adminStages: (status = 'all') => fetchAPI(`/api/v1/admin/stages?status=${status}`),
  adminActivateStage: (id: string) =>
    fetchAPI(`/api/v1/admin/stages/${id}/activate`, { method: 'PUT' }),
  adminDeactivateStage: (id: string) =>
    fetchAPI(`/api/v1/admin/stages/${id}/deactivate`, { method: 'PUT' }),
};
