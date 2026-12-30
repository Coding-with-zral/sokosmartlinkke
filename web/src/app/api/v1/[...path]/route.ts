import { NextRequest, NextResponse } from 'next/server';
import { allowLocalDemoWrites } from '@/lib/demoMode';

function demoOnly() {
  return NextResponse.json({ error: 'Read-only sample-data demo. This workflow is disabled.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
}
import { getMockDb, haversineMeters, slugify } from '@/lib/mockDb';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const path = (await context.params).path || [];
  const url = req.nextUrl;
  const sp = url.searchParams;
  const writable = allowLocalDemoWrites(url.hostname);
  if (!writable && ['admin', 'submissions', 'auth', 'users'].includes(path[0])) return demoOnly();
  const db = getMockDb();

  // /api/v1/health
  if (path[0] === 'health') {
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.1.0',
    });
  }

  // /api/v1/categories
  if (path[0] === 'categories') {
    return NextResponse.json({ categories: db.categories });
  }

  // /api/v1/search
  if (path[0] === 'search' && path.length === 1) {
    const q = (sp.get('q') || '').trim().toLowerCase();
    const categorySlug = (sp.get('category') || '').trim();
    const county = (sp.get('county') || '').trim().toLowerCase();
    const cityName = (sp.get('city') || '').trim().toLowerCase();
    const openNow = sp.get('openNow') === 'true';
    const verifiedOnly = sp.get('verified') === 'true';
    const sort = (sp.get('sort') || 'distance').toLowerCase();
    const latStr = sp.get('lat');
    const lngStr = sp.get('lng');
    const radius = parseInt(sp.get('radius') || '50000', 10);
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '50', 10)));

    let list = db.businesses.filter((b) => b.status === 'active');

    if (q) {
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.county.toLowerCase().includes(q) ||
          b.cityName.toLowerCase().includes(q) ||
          b.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }

    if (categorySlug && categorySlug !== 'all') {
      const cat = db.categories.find((c) => c.slug === categorySlug);
      list = cat ? list.filter((b) => b.categoryId === cat.id) : [];
    }

    if (county) {
      list = list.filter((b) => b.county.toLowerCase() === county);
    }

    if (cityName) {
      list = list.filter((b) => b.cityName.toLowerCase() === cityName);
    }

    if (openNow) {
      list = list.filter((b) => b.isOpenNow);
    }

    if (verifiedOnly) {
      list = list.filter((b) => b.isVerified);
    }

    const lat = latStr ? parseFloat(latStr) : NaN;
    const lng = lngStr ? parseFloat(lngStr) : NaN;
    const hasCoords = !Number.isNaN(lat) && !Number.isNaN(lng);

    let withDistance = list.map((b) => ({
      biz: b,
      distance: hasCoords ? haversineMeters(lat, lng, b.lat, b.lng) : null,
    }));

    if (hasCoords && !cityName && !county && radius < 50000) {
      const withinRadius = withDistance.filter((item) => (item.distance ?? 0) <= radius);
      if (withinRadius.length > 0) {
        withDistance = withinRadius;
      }
    }

    if (sort === 'rating') {
      withDistance.sort((a, b) => b.biz.rating - a.biz.rating || b.biz.reviewCount - a.biz.reviewCount);
    } else if (sort === 'reviews') {
      withDistance.sort((a, b) => b.biz.reviewCount - a.biz.reviewCount);
    } else if (hasCoords) {
      withDistance.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    } else {
      withDistance.sort((a, b) => b.biz.rating - a.biz.rating);
    }

    const total = withDistance.length;
    const skip = (page - 1) * limit;
    const paged = withDistance.slice(skip, skip + limit);

    return NextResponse.json({
      results: paged.map(({ biz, distance }) => {
        const cat = db.categories.find((c) => c.id === biz.categoryId);
        return {
          id: biz.id,
          name: biz.name,
          slug: biz.slug,
          description: biz.description,
          category: cat?.name || 'Other',
          categorySlug: cat?.slug || 'shop',
          categoryColor: cat?.color || '#0F5132',
          city: biz.cityName,
          county: biz.county,
          keywords: biz.keywords,
          distance,
          rating: biz.rating,
          reviewCount: biz.reviewCount,
          isOpenNow: biz.isOpenNow,
          isVerified: biz.isVerified,
          lat: biz.lat,
          lng: biz.lng,
          address: biz.address,
          phone: biz.phonePrimary,
          photos: biz.photos,
          coverPhoto: biz.coverPhoto,
          businessHours: biz.businessHours,
        };
      }),
      total,
      page,
      perPage: limit,
      totalPages: Math.ceil(total / limit),
    });
  }

  // /api/v1/search/autocomplete
  if (path[0] === 'search' && path[1] === 'autocomplete') {
    const q = (sp.get('q') || '').trim().toLowerCase();
    if (q.length < 2) {
      return NextResponse.json({ businesses: [], cities: [], stages: [] });
    }
    const businesses = db.businesses
      .filter(
        (b) =>
          b.status === 'active' &&
          (b.name.toLowerCase().includes(q) || b.keywords.some((k) => k.toLowerCase().includes(q)))
      )
      .slice(0, 5)
      .map((b) => {
        const cat = db.categories.find((c) => c.id === b.categoryId);
        return {
          id: b.id,
          name: b.name,
          slug: b.slug,
          category: cat ? { name: cat.name, slug: cat.slug } : null,
          type: 'business',
        };
      });
    const cities = db.cities
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({ id: c.id, name: c.name, county: c.county, type: 'city' }));
    const stages = db.stages
      .filter(
        (s) =>
          s.isActive &&
          (s.name.toLowerCase().includes(q) || s.commonNames.some((n) => n.toLowerCase().includes(q)))
      )
      .slice(0, 3)
      .map((s) => ({ id: s.id, name: s.name, address: s.address, type: 'matatu_stage' }));

    return NextResponse.json({ businesses, cities, stages });
  }

  // /api/v1/businesses/nearby
  if (path[0] === 'businesses' && path[1] === 'nearby') {
    const lat = parseFloat(sp.get('lat') || '');
    const lng = parseFloat(sp.get('lng') || '');
    const radius = parseInt(sp.get('radius') || '5000', 10);
    const limit = parseInt(sp.get('limit') || '20', 10);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json({ error: 'lat and lng are required' }, { status: 400 });
    }
    let items = db.businesses
      .filter((b) => b.status === 'active')
      .map((b) => ({ biz: b, distance: haversineMeters(lat, lng, b.lat, b.lng) }))
      .sort((a, b) => a.distance - b.distance);
    const within = items.filter((i) => i.distance <= radius);
    if (within.length > 0) items = within;
    items = items.slice(0, limit);

    return NextResponse.json({
      results: items.map(({ biz, distance }) => {
        const cat = db.categories.find((c) => c.id === biz.categoryId);
        return {
          id: biz.id,
          name: biz.name,
          category: cat?.name || 'Other',
          distance,
          rating: biz.rating,
          reviewCount: biz.reviewCount,
          isOpenNow: biz.isOpenNow,
          lat: biz.lat,
          lng: biz.lng,
          address: biz.address,
          phone: biz.phonePrimary,
          photos: biz.photos,
        };
      }),
    });
  }

  // /api/v1/businesses/:id/reviews
  if (path[0] === 'businesses' && path.length === 3 && path[2] === 'reviews') {
    if (!writable && !db.businesses.some((b) => b.id === path[1] && b.status === 'active')) return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    const reviews = db.reviews
      .filter((r) => r.businessId === path[1])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return NextResponse.json(reviews);
  }

  // /api/v1/businesses/:id
  if (path[0] === 'businesses' && path.length === 2) {
    const biz = db.businesses.find((b) => b.id === path[1]);
    if (!biz || (!writable && biz.status !== 'active')) return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    const category = db.categories.find((c) => c.id === biz.categoryId);
    const city = db.cities.find((c) => c.id === biz.cityId);
    const reviews = db.reviews.filter((r) => r.businessId === biz.id);
    return NextResponse.json({
      ...biz,
      category,
      city,
      reviews,
      _count: { reviews: reviews.length },
    });
  }

  // /api/v1/matatu/stages/nearby
  if (path[0] === 'matatu' && path[1] === 'stages' && path[2] === 'nearby') {
    const lat = parseFloat(sp.get('lat') || '');
    const lng = parseFloat(sp.get('lng') || '');
    const radius = parseInt(sp.get('radius') || '50000', 10);
    const q = (sp.get('q') || '').trim().toLowerCase();
    const cityFilter = (sp.get('city') || '').trim().toLowerCase();

    const hasCoords = !Number.isNaN(lat) && !Number.isNaN(lng);
    let stages = db.stages.filter((s) => s.isActive);

    if (cityFilter) {
      stages = stages.filter((s) => s.cityName.toLowerCase() === cityFilter);
    }

    if (q) {
      stages = stages.filter((s) => {
        const routes = db.routes.filter((r) => r.originStageId === s.id && r.isActive);
        return (
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.cityName.toLowerCase().includes(q) ||
          s.commonNames.some((n) => n.toLowerCase().includes(q)) ||
          routes.some(
            (r) =>
              r.destination.toLowerCase().includes(q) ||
              r.routeNumber.toLowerCase().includes(q) ||
              r.saccoName.toLowerCase().includes(q)
          )
        );
      });
    }

    let items = stages
      .map((s) => ({
        stage: s,
        distance: hasCoords ? haversineMeters(lat, lng, s.lat, s.lng) : null,
      }))
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));

    if (hasCoords && !cityFilter && radius < 50000) {
      const within = items.filter((i) => (i.distance ?? 0) <= radius);
      if (within.length > 0) items = within;
    }

    return NextResponse.json({
      results: items.map(({ stage, distance }) => ({
        ...stage,
        distance,
        routes: db.routes.filter((r) => r.originStageId === stage.id && r.isActive),
      })),
    });
  }

  // /api/v1/matatu/stages/:id
  if (path[0] === 'matatu' && path[1] === 'stages' && path.length === 3) {
    const stage = db.stages.find((s) => s.id === path[2]);
    if (!stage || (!writable && !stage.isActive)) return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    return NextResponse.json({
      ...stage,
      city: db.cities.find((c) => c.id === stage.cityId) || null,
      routes: db.routes.filter((r) => r.originStageId === stage.id && r.isActive),
    });
  }

  // /api/v1/matatu/routes
  if (path[0] === 'matatu' && path[1] === 'routes') {
    const from = sp.get('from');
    const to = (sp.get('to') || '').trim().toLowerCase();
    let routes = db.routes.filter((r) => r.isActive);
    if (from) routes = routes.filter((r) => r.originStageId === from);
    if (to) routes = routes.filter((r) => r.destination.toLowerCase().includes(to));
    routes.sort((a, b) => a.estimatedFare - b.estimatedFare);
    return NextResponse.json({
      results: routes.map((r) => {
        const origin = db.stages.find((s) => s.id === r.originStageId);
        return {
          ...r,
          originStage: origin ? { name: origin.name, lat: origin.lat, lng: origin.lng } : null,
        };
      }),
    });
  }

  // /api/v1/cities
  if (path[0] === 'cities' && path.length === 1) {
    const county = (sp.get('county') || '').trim().toLowerCase();
    const search = (sp.get('search') || '').trim().toLowerCase();
    const limit = parseInt(sp.get('limit') || '150', 10);
    let cities = [...db.cities];
    if (county) cities = cities.filter((c) => c.county.toLowerCase() === county);
    if (search) cities = cities.filter((c) => c.name.toLowerCase().includes(search));
    cities.sort((a, b) => b.population - a.population);
    const sliced = cities.slice(0, limit);
    return NextResponse.json({ cities: sliced, total: sliced.length });
  }

  // /api/v1/cities/:id/businesses
  if (path[0] === 'cities' && path.length === 3 && path[2] === 'businesses') {
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10));
    const limit = Math.max(1, parseInt(sp.get('limit') || '20', 10));
    const categorySlug = sp.get('category');
    let list = db.businesses.filter((b) => b.cityId === path[1] && b.status === 'active');
    if (categorySlug) {
      const cat = db.categories.find((c) => c.slug === categorySlug);
      list = cat ? list.filter((b) => b.categoryId === cat.id) : [];
    }
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit).map((b) => ({
      ...b,
      category: db.categories.find((c) => c.id === b.categoryId) || null,
    }));
    return NextResponse.json({ businesses: paged, total, page, totalPages: Math.ceil(total / limit) });
  }

  // /api/v1/cities/:id/stages
  if (path[0] === 'cities' && path.length === 3 && path[2] === 'stages') {
    const stages = db.stages
      .filter((s) => s.cityId === path[1] && s.isActive)
      .map((s) => ({ ...s, routes: db.routes.filter((r) => r.originStageId === s.id && r.isActive) }));
    return NextResponse.json({ stages });
  }

  // /api/v1/cities/:id
  if (path[0] === 'cities' && path.length === 2) {
    const city = db.cities.find((c) => c.id === path[1]);
    if (!city) return NextResponse.json({ error: 'City not found' }, { status: 404 });
    return NextResponse.json({
      ...city,
      _count: {
        businesses: db.businesses.filter((b) => b.cityId === city.id).length,
        matatuStages: db.stages.filter((s) => s.cityId === city.id).length,
      },
    });
  }

  // /api/v1/submissions/me
  if (path[0] === 'submissions' && path[1] === 'me') {
    const userId = sp.get('userId');
    if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    return NextResponse.json(db.submissions.filter((s) => s.submittedById === userId));
  }

  // /api/v1/submissions/:id
  if (path[0] === 'submissions' && path.length === 2) {
    const sub = db.submissions.find((s) => s.id === path[1]);
    if (!sub) return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    return NextResponse.json(sub);
  }

  // /api/v1/places/autocomplete
  if (path[0] === 'places' && path[1] === 'autocomplete') {
    const input = (sp.get('input') || '').trim().toLowerCase();
    if (input.length < 2) return NextResponse.json({ predictions: [] });

    const cityMatches = db.cities
      .filter((c) => c.name.toLowerCase().includes(input) || c.county.toLowerCase().includes(input))
      .slice(0, 5)
      .map((c) => ({
        placeId: `local-city-${c.id}`,
        description: `${c.name}, ${c.county} County, Kenya`,
        mainText: c.name,
        secondaryText: `${c.county} County, Kenya`,
      }));

    const stageMatches = db.stages
      .filter((s) => s.name.toLowerCase().includes(input) || s.address.toLowerCase().includes(input))
      .slice(0, 3)
      .map((s) => ({
        placeId: `local-stage-${s.id}`,
        description: `${s.name}, ${s.address}`,
        mainText: s.name,
        secondaryText: s.address,
      }));

    return NextResponse.json({ predictions: [...stageMatches, ...cityMatches].slice(0, 8) });
  }

  // /api/v1/places/details
  if (path[0] === 'places' && path[1] === 'details') {
    const placeId = sp.get('place_id') || '';
    if (placeId.startsWith('local-city-')) {
      const id = placeId.replace('local-city-', '');
      const city = db.cities.find((c) => c.id === id);
      if (city) {
        return NextResponse.json({
          place_id: placeId,
          name: city.name,
          formatted_address: `${city.name}, ${city.county} County, Kenya`,
          geometry: { location: { lat: city.lat, lng: city.lng } },
        });
      }
    }
    if (placeId.startsWith('local-stage-')) {
      const id = placeId.replace('local-stage-', '');
      const stage = db.stages.find((s) => s.id === id);
      if (stage) {
        return NextResponse.json({
          place_id: placeId,
          name: stage.name,
          formatted_address: stage.address,
          geometry: { location: { lat: stage.lat, lng: stage.lng } },
        });
      }
    }
    return NextResponse.json({ error: 'Place not found' }, { status: 404 });
  }

  // /api/v1/admin/dashboard
  if (path[0] === 'admin' && path[1] === 'dashboard') {
    const pendingSubs = db.submissions.filter((s) => s.status === 'pending');
    return NextResponse.json({
      stats: {
        totalBusinesses: db.businesses.length,
        pendingBusinesses: db.businesses.filter((b) => b.status === 'pending_review').length,
        totalStages: db.stages.length,
        pendingStages: db.stages.filter((s) => !s.isActive).length,
        totalSubmissions: db.submissions.length,
        pendingSubmissions: pendingSubs.length,
        totalRoutes: db.routes.length,
        totalReviews: db.reviews.length,
      },
      recentSubmissions: pendingSubs.slice(0, 10).map((s) => ({
        id: s.id,
        type: s.submissionType,
        status: s.status,
        submittedBy: s.submittedByName || 'Community User',
        targetName:
          db.businesses.find((b) => b.id === s.businessId)?.name ||
          db.stages.find((st) => st.id === s.matatuStageId)?.name ||
          'N/A',
        createdAt: s.createdAt,
      })),
    });
  }

  // /api/v1/admin/submissions
  if (path[0] === 'admin' && path[1] === 'submissions') {
    const status = sp.get('status') || 'all';
    const list = status === 'all' ? db.submissions : db.submissions.filter((s) => s.status === status);
    return NextResponse.json({
      submissions: list
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((s) => ({
          ...s,
          targetName:
            db.businesses.find((b) => b.id === s.businessId)?.name ||
            db.stages.find((st) => st.id === s.matatuStageId)?.name ||
            (s.data?.name as string) ||
            'Listing',
        })),
      total: list.length,
      page: 1,
      totalPages: 1,
    });
  }

  // /api/v1/admin/businesses
  if (path[0] === 'admin' && path[1] === 'businesses') {
    const status = sp.get('status') || 'all';
    const list = status === 'all' ? db.businesses : db.businesses.filter((b) => b.status === status);
    return NextResponse.json({
      businesses: list
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => ({
          ...b,
          category: db.categories.find((c) => c.id === b.categoryId) || null,
          city: db.cities.find((c) => c.id === b.cityId) || null,
        })),
      total: list.length,
      page: 1,
      totalPages: 1,
    });
  }

  // /api/v1/admin/stages
  if (path[0] === 'admin' && path[1] === 'stages') {
    const status = sp.get('status') || 'all';
    const list =
      status === 'pending'
        ? db.stages.filter((s) => !s.isActive)
        : status === 'active'
          ? db.stages.filter((s) => s.isActive)
          : db.stages;
    return NextResponse.json({
      stages: list
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((s) => ({
          ...s,
          city: db.cities.find((c) => c.id === s.cityId) || null,
          _count: { routes: db.routes.filter((r) => r.originStageId === s.id).length },
        })),
      total: list.length,
      page: 1,
      totalPages: 1,
    });
  }

  return NextResponse.json({ error: 'Endpoint not found', path: url.pathname }, { status: 404 });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  if (!allowLocalDemoWrites(req.nextUrl.hostname)) return demoOnly();
  const path = (await context.params).path || [];
  const db = getMockDb();
  const body = await req.json().catch(() => ({}));

  // POST /api/v1/businesses
  if (path[0] === 'businesses' && path.length === 1) {
    const {
      name,
      categorySlug = 'shop',
      description = '',
      lat,
      lng,
      address = '',
      county = '',
      city = '',
      phonePrimary = '',
      keywords = [],
      submittedByName = 'Community User',
    } = body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Business name is required' }, { status: 400 });
    }
    const cityRecord =
      db.cities.find((c) => c.name.toLowerCase() === String(city).toLowerCase()) || db.cities[0];
    const catRecord = db.categories.find((c) => c.slug === categorySlug) || db.categories[1];
    const bizId = makeId('biz');
    const bizLat = typeof lat === 'number' && !Number.isNaN(lat) ? lat : cityRecord.lat;
    const bizLng = typeof lng === 'number' && !Number.isNaN(lng) ? lng : cityRecord.lng;

    const business = {
      id: bizId,
      name: name.trim(),
      slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
      description: String(description || `${catRecord.name} located in ${cityRecord.name}.`),
      lat: bizLat,
      lng: bizLng,
      address: address || `${cityRecord.name} Town Centre`,
      county: county || cityRecord.county,
      cityId: cityRecord.id,
      cityName: cityRecord.name,
      categoryId: catRecord.id,
      keywords: Array.isArray(keywords)
        ? keywords
        : String(keywords)
            .split(',')
            .map((k) => k.trim().toLowerCase())
            .filter(Boolean),
      phonePrimary: String(phonePrimary || ''),
      status: 'pending_review',
      source: 'user_submitted',
      isVerified: false,
      isClaimed: false,
      rating: 0,
      reviewCount: 0,
      isOpenNow: true,
      businessHours: {
        monday: { open: '08:00', close: '18:00' },
        tuesday: { open: '08:00', close: '18:00' },
        wednesday: { open: '08:00', close: '18:00' },
        thursday: { open: '08:00', close: '18:00' },
        friday: { open: '08:00', close: '18:00' },
        saturday: { open: '08:00', close: '17:00' },
        sunday: { open: '09:00', close: '14:00' },
      },
      photos: [],
      coverPhoto: '',
      createdAt: new Date().toISOString(),
    };

    db.businesses.push(business);
    db.submissions.push({
      id: makeId('sub'),
      submissionType: 'new_business',
      status: 'pending',
      submittedById: 'community-user',
      submittedByName: String(submittedByName || 'Community User'),
      businessId: bizId,
      data: { name: business.name, city: business.cityName, category: catRecord.name, address: business.address },
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        message: 'Business submitted for review.',
        business,
      },
      { status: 201 }
    );
  }

  // POST /api/v1/businesses/:id/reviews
  if (path[0] === 'businesses' && path.length === 3 && path[2] === 'reviews') {
    const biz = db.businesses.find((b) => b.id === path[1]);
    if (!biz) return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    const rating = Math.round(Number(body.rating));
    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }
    const text = String(body.text || '').trim();
    const authorName = String(body.authorName || 'Local Visitor').trim() || 'Local Visitor';

    const review = {
      id: makeId('rev'),
      businessId: biz.id,
      authorName,
      rating,
      text,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    const prevTotal = biz.rating * biz.reviewCount;
    const newCount = biz.reviewCount + 1;
    biz.reviewCount = newCount;
    biz.rating = Number(((prevTotal + rating) / newCount).toFixed(1));

    return NextResponse.json(
      {
        review,
        rating: biz.rating,
        reviewCount: biz.reviewCount,
      },
      { status: 201 }
    );
  }

  // POST /api/v1/matatu/stages
  if (path[0] === 'matatu' && path[1] === 'stages' && path.length === 2) {
    const {
      name,
      lat,
      lng,
      address = '',
      county = '',
      city = '',
      stageType = 'stage',
      commonNames = [],
      facilities = {},
      operatingHours = '05:00-23:00',
      submittedById = 'community-user',
      submittedByName = 'Community User',
    } = body;
    if (!name || typeof lat !== 'number' || typeof lng !== 'number') {
      return NextResponse.json({ error: 'name, lat, and lng are required' }, { status: 400 });
    }
    const cityRecord =
      db.cities.find((c) => c.name.toLowerCase() === String(city).toLowerCase()) || db.cities[0];
    const stageId = makeId('stage');
    const stage = {
      id: stageId,
      name: String(name).trim(),
      commonNames: Array.isArray(commonNames) ? commonNames : [],
      lat,
      lng,
      address: address || `${cityRecord.name}`,
      county: county || cityRecord.county,
      cityId: cityRecord.id,
      cityName: cityRecord.name,
      stageType,
      facilities,
      safetyRating: 4.0,
      crowdLevel: 'medium',
      operatingHours,
      isActive: false,
      createdAt: new Date().toISOString(),
    };
    db.stages.push(stage);
    db.submissions.push({
      id: makeId('sub'),
      submissionType: 'matatu_stage',
      status: 'pending',
      submittedById,
      submittedByName: String(submittedByName || 'Community User'),
      matatuStageId: stageId,
      data: { name: stage.name, city: stage.cityName, address: stage.address },
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json(
      {
        message: 'Matatu stage submitted for review. Thank you for contributing!',
        stage: { id: stage.id, name: stage.name, status: 'pending' },
      },
      { status: 201 }
    );
  }

  // POST /api/v1/matatu/routes
  if (path[0] === 'matatu' && path[1] === 'routes' && path.length === 2) {
    const {
      originStageId,
      routeNumber,
      destination,
      saccoName = 'Local Sacco',
      estimatedFare = 50,
      estimatedDuration = 25,
      frequency = 'Every 10 min',
    } = body;
    const stage = db.stages.find((s) => s.id === originStageId);
    if (!stage) return NextResponse.json({ error: 'Origin stage not found' }, { status: 404 });
    if (!routeNumber || !destination) {
      return NextResponse.json({ error: 'routeNumber and destination are required' }, { status: 400 });
    }
    const route = {
      id: makeId('route'),
      originStageId,
      routeNumber: String(routeNumber).trim(),
      destination: String(destination).trim(),
      saccoName: String(saccoName || 'Local Sacco').trim(),
      estimatedFare: Number(estimatedFare) || 50,
      estimatedDuration: Number(estimatedDuration) || 25,
      operatingHours: '05:00-23:00',
      frequency: String(frequency || 'Every 10 min'),
      isActive: true,
    };
    db.routes.push(route);
    return NextResponse.json(route, { status: 201 });
  }

  // POST /api/v1/submissions
  if (path[0] === 'submissions' && path.length === 1) {
    const sub = {
      id: makeId('sub'),
      submissionType: body.submissionType || 'new_business',
      status: 'pending',
      submittedById: body.submittedById || 'community-user',
      submittedByName: body.submittedByName || 'Community User',
      businessId: body.businessId || null,
      matatuStageId: body.matatuStageId || null,
      data: body.data || {},
      createdAt: new Date().toISOString(),
    };
    db.submissions.push(sub);
    return NextResponse.json(
      {
        message: 'Submission received and is pending review.',
        submission: {
          id: sub.id,
          type: sub.submissionType,
          status: sub.status,
          createdAt: sub.createdAt,
        },
      },
      { status: 201 }
    );
  }

  // POST /api/v1/admin/submissions/:id/approve
  if (path[0] === 'admin' && path[1] === 'submissions' && path[3] === 'approve') {
    const sub = db.submissions.find((s) => s.id === path[2]);
    if (!sub) return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    sub.status = 'approved';
    sub.adminNotes = body.adminNotes || null;
    sub.reviewedAt = new Date().toISOString();
    if (sub.matatuStageId) {
      const st = db.stages.find((s) => s.id === sub.matatuStageId);
      if (st) st.isActive = true;
    }
    if (sub.businessId) {
      const biz = db.businesses.find((b) => b.id === sub.businessId);
      if (biz) {
        biz.status = 'active';
        biz.isVerified = true;
      }
    }
    return NextResponse.json({ message: 'Submission approved', submission: sub });
  }

  // POST /api/v1/admin/submissions/:id/reject
  if (path[0] === 'admin' && path[1] === 'submissions' && path[3] === 'reject') {
    const sub = db.submissions.find((s) => s.id === path[2]);
    if (!sub) return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    sub.status = 'rejected';
    sub.adminNotes = body.adminNotes || null;
    sub.reviewedAt = new Date().toISOString();
    if (sub.businessId) {
      const biz = db.businesses.find((b) => b.id === sub.businessId);
      if (biz && biz.status === 'pending_review') biz.status = 'rejected';
    }
    return NextResponse.json({ message: 'Submission rejected', submission: sub });
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  if (!allowLocalDemoWrites(req.nextUrl.hostname)) return demoOnly();
  const path = (await context.params).path || [];
  const db = getMockDb();
  const body = await req.json().catch(() => ({}));

  if (path[0] === 'admin' && path[1] === 'businesses' && path[3] === 'status') {
    const biz = db.businesses.find((b) => b.id === path[2]);
    if (!biz) return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    biz.status = body.status || biz.status;
    if (biz.status === 'active') biz.isVerified = true;
    return NextResponse.json({ message: `Business status updated to ${biz.status}`, business: biz });
  }

  if (path[0] === 'admin' && path[1] === 'stages' && path[3] === 'activate') {
    const stage = db.stages.find((s) => s.id === path[2]);
    if (!stage) return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    stage.isActive = true;
    return NextResponse.json({ message: 'Stage activated', stage });
  }

  if (path[0] === 'admin' && path[1] === 'stages' && path[3] === 'deactivate') {
    const stage = db.stages.find((s) => s.id === path[2]);
    if (!stage) return NextResponse.json({ error: 'Stage not found' }, { status: 404 });
    stage.isActive = false;
    return NextResponse.json({ message: 'Stage paused', stage });
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}
