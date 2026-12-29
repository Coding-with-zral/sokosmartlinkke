import kenyaCitiesData from '@/data/kenya-cities.json';

export interface CityRecord {
  id: string;
  name: string;
  county: string;
  status: string;
  population: number;
  lat: number;
  lng: number;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  sortOrder: number;
}

export interface BusinessRecord {
  id: string;
  googlePlaceId?: string | null;
  name: string;
  slug: string;
  description: string;
  lat: number;
  lng: number;
  address: string;
  county: string;
  cityId: string;
  cityName: string;
  categoryId: string;
  keywords: string[];
  phonePrimary: string;
  website?: string | null;
  status: string;
  source: string;
  isVerified: boolean;
  isClaimed: boolean;
  claimedById?: string | null;
  rating: number;
  reviewCount: number;
  isOpenNow: boolean;
  businessHours: Record<string, { open: string; close: string }>;
  photos: Array<{ url: string; caption: string }>;
  coverPhoto: string;
  createdAt: string;
}

export interface MatatuRouteRecord {
  id: string;
  routeNumber: string;
  saccoName: string;
  originStageId: string;
  destination: string;
  estimatedFare: number;
  estimatedDuration: number;
  operatingHours: string;
  frequency: string;
  isActive: boolean;
}

export interface MatatuStageRecord {
  id: string;
  name: string;
  commonNames: string[];
  lat: number;
  lng: number;
  address: string;
  county: string;
  cityId: string;
  cityName: string;
  stageType: string;
  facilities: Record<string, boolean | undefined>;
  safetyRating: number;
  crowdLevel: string;
  operatingHours: string;
  isActive: boolean;
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  businessId: string;
  userId?: string | null;
  authorName: string;
  rating: number;
  text: string;
  helpfulCount: number;
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  submissionType: string;
  status: string;
  submittedById: string;
  submittedByName: string;
  businessId?: string | null;
  matatuStageId?: string | null;
  data: Record<string, unknown>;
  adminNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface MockStore {
  cities: CityRecord[];
  categories: CategoryRecord[];
  businesses: BusinessRecord[];
  stages: MatatuStageRecord[];
  routes: MatatuRouteRecord[];
  reviews: ReviewRecord[];
  submissions: SubmissionRecord[];
}

export function slugify(str: string): string {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const DEFAULT_HOURS: Record<string, { open: string; close: string }> = {
  monday: { open: '06:00', close: '18:00' },
  tuesday: { open: '06:00', close: '18:00' },
  wednesday: { open: '06:00', close: '18:00' },
  thursday: { open: '06:00', close: '18:00' },
  friday: { open: '06:00', close: '18:00' },
  saturday: { open: '07:00', close: '17:00' },
  sunday: { open: '08:00', close: '14:00' },
};

function photoForBusiness(name: string, slug: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('maasai') || lower.includes('curio') || lower.includes('soapstone')) {
    return '/images/maasai_crafts_market.jpg';
  }
  if (lower.includes('veggie') || lower.includes('marikiti') || lower.includes('cereal') || lower.includes('fish') || lower.includes('tea')) {
    return '/images/fresh_produce_stall.jpg';
  }
  if (slug === 'market') {
    return '/images/kenya_market_hero.jpg';
  }
  return '';
}

function buildInitialStore(): MockStore {
  const cities: CityRecord[] = (kenyaCitiesData as Array<Omit<CityRecord, 'id'>>).map((c, idx) => ({
    id: `city-${idx + 1}`,
    name: c.name,
    county: c.county,
    status: c.status,
    population: c.population,
    lat: c.lat,
    lng: c.lng,
  }));

  const categories: CategoryRecord[] = [
    { id: 'cat-1', name: 'Market', slug: 'market', icon: 'store', color: '#0F5132', sortOrder: 1 },
    { id: 'cat-2', name: 'Shop', slug: 'shop', icon: 'shopping-bag', color: '#1E40AF', sortOrder: 2 },
    { id: 'cat-3', name: 'Matatu Stage', slug: 'matatu-stage', icon: 'bus', color: '#166534', sortOrder: 3 },
    { id: 'cat-4', name: 'Food & Dining', slug: 'food', icon: 'utensils', color: '#9A3412', sortOrder: 4 },
    { id: 'cat-5', name: 'Services', slug: 'service', icon: 'wrench', color: '#475569', sortOrder: 5 },
    { id: 'cat-6', name: 'Health', slug: 'health', icon: 'heart-pulse', color: '#9F1239', sortOrder: 6 },
    { id: 'cat-7', name: 'Education', slug: 'education', icon: 'graduation-cap', color: '#155E75', sortOrder: 7 },
    { id: 'cat-8', name: 'Hardware', slug: 'hardware', icon: 'hammer', color: '#78350F', sortOrder: 8 },
    { id: 'cat-9', name: 'Electronics', slug: 'electronics', icon: 'smartphone', color: '#334155', sortOrder: 9 },
    { id: 'cat-10', name: 'Beauty', slug: 'beauty', icon: 'sparkles', color: '#9D174D', sortOrder: 10 },
  ];

  const findCity = (name: string) => cities.find((c) => c.name === name);
  const findCat = (slug: string) => categories.find((c) => c.slug === slug);

  const seedBusinesses = [
    { name: 'Gikomba Mitumba Market', lat: -1.2845, lng: 36.8456, city: 'Nairobi', category: 'market', address: 'Gikomba, Kamukunji, Nairobi', phone: '+254712345678', keywords: ['mitumba', 'clothes', 'wholesale', 'shoes'], desc: "Kenya's largest open-air second-hand clothing and footwear market, busiest before 9 AM on restock days.", rating: 4.5, reviewCount: 184, isOpenNow: true },
    { name: 'Marikiti Wet Market', lat: -1.2867, lng: 36.8219, city: 'Nairobi', category: 'market', address: 'Wakulima Lane, Nairobi CBD', phone: '+254723456789', keywords: ['vegetables', 'fruits', 'fish', 'meat', 'produce'], desc: 'Central wholesale and retail fresh produce market serving Nairobi restaurants and households daily.', rating: 4.3, reviewCount: 142, isOpenNow: true },
    { name: 'Maasai Market Curios', lat: -1.2921, lng: 36.8219, city: 'Nairobi', category: 'market', address: 'Kijabe Street, Nairobi', phone: '+254734567890', keywords: ['beads', 'souvenirs', 'handicrafts', 'kiondo'], desc: 'Open-air artisan showcase featuring beadwork, kiondo baskets, soapstone, and wood carvings.', rating: 4.7, reviewCount: 118, isOpenNow: true },
    { name: "Mama Njoro's Salon", lat: -4.0472, lng: 39.6641, city: 'Mombasa', category: 'beauty', address: 'Majengo, Mombasa', phone: '+254745678901', keywords: ['salon', 'braiding', 'manicure', 'hair'], desc: 'Neighborhood hair braiding, locs maintenance, and natural skincare studio in Majengo.', rating: 4.6, reviewCount: 64, isOpenNow: true },
    { name: 'Kisumu Fish Market', lat: -0.0917, lng: 34.768, city: 'Kisumu', category: 'market', address: 'Dunga / Lake Victoria Shore, Kisumu', phone: '+254756789012', keywords: ['fish', 'tilapia', 'omena', 'fresh'], desc: 'Direct lakeside landing market for fresh tilapia, Nile perch, and sun-dried omena.', rating: 4.4, reviewCount: 95, isOpenNow: true },
    { name: 'Eldoret Cereal Market', lat: 0.52, lng: 35.27, city: 'Eldoret', category: 'market', address: 'Uganda Road, Eldoret Town Centre', phone: '+254767890123', keywords: ['maize', 'beans', 'cereals', 'grains'], desc: 'Regional wholesale grain exchange supplying maize, beans, millet, and sorghum across western Kenya.', rating: 4.2, reviewCount: 73, isOpenNow: true },
    { name: 'Nakuru Veggie Market', lat: -0.3031, lng: 36.08, city: 'Nakuru', category: 'market', address: 'Wakulima Market Road, Nakuru', phone: '+254778901234', keywords: ['vegetables', 'potatoes', 'cabbage', 'farm'], desc: 'Fresh farm produce sourced daily from Rift Valley growers including potatoes, carrots, and greens.', rating: 4.5, reviewCount: 109, isOpenNow: true },
    { name: 'M-Pesa Agent — Baba Yusuf', lat: 3.1167, lng: 35.598, city: 'Lodwar', category: 'service', address: 'Lodwar Main Street', phone: '+254789012345', keywords: ['mpesa', 'money', 'agent', 'banking'], desc: 'Trusted mobile money agency for cash withdrawals, deposits, bill payments, and airtime.', rating: 4.1, reviewCount: 38, isOpenNow: true },
    { name: 'Kakamega Herbal Market', lat: 0.2827, lng: 34.7519, city: 'Kakamega', category: 'market', address: 'Kakamega Town Centre', phone: '+254701234567', keywords: ['herbs', 'medicine', 'traditional', 'roots'], desc: 'Traditional botanical remedies, teas, and locally harvested herbal supplies.', rating: 4.0, reviewCount: 47, isOpenNow: false },
    { name: 'Thika Machinery Market', lat: -1.0388, lng: 37.0834, city: 'Thika', category: 'hardware', address: 'Commercial Street, Thika', phone: '+254712345679', keywords: ['machinery', 'tools', 'hardware', 'farm'], desc: 'Industrial machinery parts, welding supplies, irrigation kits, and agricultural equipment.', rating: 4.3, reviewCount: 56, isOpenNow: true },
    { name: 'Malindi Beach Curios', lat: -3.2176, lng: 40.1191, city: 'Malindi', category: 'market', address: 'Lamu Road, Malindi', phone: '+254723456780', keywords: ['souvenirs', 'beach', 'shells', 'kiondo'], desc: 'Coastal craft stalls selling woven kikoy wraps, carved dhow models, and handmade jewelry.', rating: 4.8, reviewCount: 82, isOpenNow: true },
    { name: 'Kitale Agrovet', lat: 1.0157, lng: 35.0067, city: 'Kitale', category: 'service', address: 'Kenyatta Street, Kitale', phone: '+254734567891', keywords: ['agrovet', 'fertilizer', 'seeds', 'pesticides'], desc: 'Certified agricultural supplies, hybrid maize seeds, animal feed, and veterinary advisory.', rating: 4.4, reviewCount: 61, isOpenNow: true },
    { name: 'Meru Produce & Miraa Market', lat: 0.0463, lng: 37.6559, city: 'Meru', category: 'market', address: 'Makutano Junction, Meru', phone: '+254745678902', keywords: ['miraa', 'produce', 'wholesale', 'macadamia'], desc: 'Busy highland trading center for fresh agricultural commodities and regional distribution.', rating: 3.9, reviewCount: 129, isOpenNow: true },
    { name: 'Kericho Tea Market', lat: -0.3689, lng: 35.2863, city: 'Kericho', category: 'market', address: 'Isaac Salat Road, Kericho', phone: '+254756789013', keywords: ['tea', 'leaves', 'green', 'loose-leaf'], desc: 'Direct-from-estate Kenyan highland black and green loose-leaf tea merchants.', rating: 4.6, reviewCount: 91, isOpenNow: true },
    { name: 'Kisii Soapstone Market', lat: -0.6773, lng: 34.7796, city: 'Kisii', category: 'market', address: 'Hospital Road, Kisii Town', phone: '+254767890124', keywords: ['soapstone', 'carvings', 'art', 'sculptures'], desc: 'Cooperative market showcasing Tabaka soapstone sculptures, chess sets, and homeware.', rating: 4.7, reviewCount: 68, isOpenNow: false },
    { name: 'Mama Oliech Fish Restaurant', lat: -1.2981, lng: 36.7905, city: 'Nairobi', category: 'food', address: 'Marcus Garvey Road, Kilimani, Nairobi', phone: '+254720998811', keywords: ['fish', 'ugali', 'nyama', 'lunch'], desc: 'Classic Kenyan dining spot known for crisp whole tilapia, ugali, and fresh kachumbari.', rating: 4.6, reviewCount: 215, isOpenNow: true },
    { name: 'Kariakor Electronics Hub', lat: -1.2815, lng: 36.8359, city: 'Nairobi', category: 'electronics', address: 'Racecourse Road, Nairobi', phone: '+254708112233', keywords: ['phones', 'chargers', 'repair', 'audio'], desc: 'Accessories, smartphone repairs, solar lanterns, and audio equipment retailers.', rating: 4.1, reviewCount: 63, isOpenNow: true },
    { name: 'Kilifi Fresh Bakery', lat: -3.6305, lng: 39.8499, city: 'Kilifi', category: 'food', address: 'Bofa Road, Kilifi', phone: '+254715667788', keywords: ['bakery', 'bread', 'mahamri', 'coffee'], desc: 'Morning bakery turning out warm Swahili mahamri, chapati, sourdough loaves, and coastal coffee.', rating: 4.8, reviewCount: 54, isOpenNow: true },
  ];

  const now = new Date().toISOString();
  const businesses: BusinessRecord[] = seedBusinesses.map((biz, idx) => {
    const cityRecord = findCity(biz.city) || cities[0];
    const catRecord = findCat(biz.category) || categories[0];
    const cover = photoForBusiness(biz.name, catRecord.slug);
    return {
      id: `biz-${idx + 1}`,
      name: biz.name,
      slug: slugify(biz.name),
      description: biz.desc,
      lat: biz.lat,
      lng: biz.lng,
      address: biz.address,
      county: cityRecord.county,
      cityId: cityRecord.id,
      cityName: cityRecord.name,
      categoryId: catRecord.id,
      keywords: biz.keywords,
      phonePrimary: biz.phone,
      status: 'active',
      source: 'seed',
      isVerified: true,
      isClaimed: false,
      rating: biz.rating,
      reviewCount: biz.reviewCount,
      isOpenNow: biz.isOpenNow,
      businessHours: DEFAULT_HOURS,
      photos: cover ? [{ url: cover, caption: biz.name }] : [],
      coverPhoto: cover,
      createdAt: now,
    };
  });

  // Add one pending business so moderation queue has an example ready
  const nairobiCity = findCity('Nairobi') || cities[0];
  const shopCat = findCat('shop') || categories[1];
  const pendingBizId = 'biz-pending-1';
  businesses.push({
    id: pendingBizId,
    name: 'Westlands Organic Grocer',
    slug: 'westlands-organic-grocer',
    description: 'Farm-direct organic vegetables, honey, and roasted Kenyan coffee beans near Sarit Centre.',
    lat: -1.2648,
    lng: 36.803,
    address: 'Ring Road Westlands, Nairobi',
    county: nairobiCity.county,
    cityId: nairobiCity.id,
    cityName: nairobiCity.name,
    categoryId: shopCat.id,
    keywords: ['organic', 'grocer', 'honey', 'coffee'],
    phonePrimary: '+254799223344',
    status: 'pending_review',
    source: 'user_submitted',
    isVerified: false,
    isClaimed: false,
    rating: 0,
    reviewCount: 0,
    isOpenNow: true,
    businessHours: DEFAULT_HOURS,
    photos: [{ url: '/images/fresh_produce_stall.jpg', caption: 'Fresh Produce' }],
    coverPhoto: '/images/fresh_produce_stall.jpg',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  });

  const seedStages = [
    { name: 'Kenyatta Hospital Stage', lat: -1.3012, lng: 36.8065, city: 'Nairobi', commonNames: ['KNH Stage'], type: 'stage', facilities: { shelter: true, lighting: true, security: true }, address: 'Hospital Road, Upper Hill, Nairobi', safetyRating: 4.4, crowdLevel: 'medium' },
    { name: 'Odeon Cinema Stage', lat: -1.2833, lng: 36.8219, city: 'Nairobi', commonNames: ['Odeon'], type: 'terminal', facilities: { shelter: true, lighting: true, security: true, toilet: true }, address: 'Tom Mboya Street, Nairobi CBD', safetyRating: 4.1, crowdLevel: 'high' },
    { name: 'Ambassadeur Stage', lat: -1.2852, lng: 36.8256, city: 'Nairobi', commonNames: ['Ambassadeur'], type: 'stage', facilities: { shelter: true, lighting: true }, address: 'Moi Avenue, Nairobi CBD', safetyRating: 4.0, crowdLevel: 'high' },
    { name: 'Koja Stage', lat: -1.2812, lng: 36.8185, city: 'Nairobi', commonNames: ['Koja', 'Khoja'], type: 'stage', facilities: { shelter: true }, address: 'River Road, Nairobi CBD', safetyRating: 3.9, crowdLevel: 'high' },
    { name: 'Muthurwa Stage', lat: -1.2849, lng: 36.8355, city: 'Nairobi', commonNames: ['Muthurwa'], type: 'terminal', facilities: { shelter: true, lighting: true, security: true }, address: 'Landhies Road, Muthurwa, Nairobi', safetyRating: 3.8, crowdLevel: 'high' },
    { name: 'Mombasa CBD Stage', lat: -4.0435, lng: 39.6682, city: 'Mombasa', commonNames: ['Mwembe Tayari'], type: 'terminal', facilities: { shelter: true, lighting: true, security: true, toilet: true }, address: 'Digo Road, Mombasa CBD', safetyRating: 4.2, crowdLevel: 'medium' },
    { name: 'Kisumu Bus Park', lat: -0.1022, lng: 34.7617, city: 'Kisumu', commonNames: ['Kisumu Stage'], type: 'terminal', facilities: { shelter: true, lighting: true, security: true }, address: 'Jomo Kenyatta Highway, Kisumu', safetyRating: 4.3, crowdLevel: 'medium' },
    { name: 'Nakuru Stage', lat: -0.3031, lng: 36.08, city: 'Nakuru', commonNames: ['Nakuru Main Stage'], type: 'terminal', facilities: { shelter: true, lighting: true }, address: 'Kenyatta Avenue, Nakuru', safetyRating: 4.2, crowdLevel: 'medium' },
    { name: 'Eldoret Stage', lat: 0.5143, lng: 35.2698, city: 'Eldoret', commonNames: ['Eldoret Main'], type: 'terminal', facilities: { shelter: true, lighting: true, security: true }, address: 'Uganda Road, Eldoret', safetyRating: 4.5, crowdLevel: 'low' },
  ];

  const stages: MatatuStageRecord[] = seedStages.map((s, idx) => {
    const cityRecord = findCity(s.city) || cities[0];
    return {
      id: `stage-${idx + 1}`,
      name: s.name,
      commonNames: s.commonNames,
      lat: s.lat,
      lng: s.lng,
      address: s.address,
      county: cityRecord.county,
      cityId: cityRecord.id,
      cityName: cityRecord.name,
      stageType: s.type,
      facilities: s.facilities,
      safetyRating: s.safetyRating,
      crowdLevel: s.crowdLevel,
      operatingHours: '05:00-23:00',
      isActive: true,
      createdAt: now,
    };
  });

  // Add one pending stage for moderation demo
  const thikaCity = findCity('Thika') || cities[0];
  const pendingStageId = 'stage-pending-1';
  stages.push({
    id: pendingStageId,
    name: 'Makongeni Phase 4 Stage',
    commonNames: ['Makongeni Stage'],
    lat: -1.045,
    lng: 37.105,
    address: 'Garissa Road, Thika',
    county: thikaCity.county,
    cityId: thikaCity.id,
    cityName: thikaCity.name,
    stageType: 'stage',
    facilities: { shelter: true, lighting: false, security: true, toilet: false },
    safetyRating: 4.1,
    crowdLevel: 'medium',
    operatingHours: '05:30-22:00',
    isActive: false,
    createdAt: new Date(Date.now() - 43200000).toISOString(),
  });

  const seedRoutes = [
    { stage: 'Kenyatta Hospital Stage', number: '4W', destination: 'Westlands', sacco: 'KBS', fare: 80, duration: 25, frequency: 'Every 10 min' },
    { stage: 'Kenyatta Hospital Stage', number: '46', destination: 'Yaya Centre', sacco: 'City Hoppa', fare: 50, duration: 15, frequency: 'Every 8 min' },
    { stage: 'Odeon Cinema Stage', number: '11', destination: 'Kibra', sacco: 'KBS', fare: 40, duration: 20, frequency: 'Every 5 min' },
    { stage: 'Odeon Cinema Stage', number: '15', destination: 'Langata', sacco: 'City Hoppa', fare: 60, duration: 30, frequency: 'Every 10 min' },
    { stage: 'Odeon Cinema Stage', number: '102', destination: 'Kikuyu', sacco: 'Super Metro', fare: 80, duration: 40, frequency: 'Every 7 min' },
    { stage: 'Ambassadeur Stage', number: '9', destination: 'Eastleigh', sacco: 'Forward', fare: 50, duration: 20, frequency: 'Every 6 min' },
    { stage: 'Ambassadeur Stage', number: '14', destination: 'Buruburu', sacco: 'City Hoppa', fare: 60, duration: 28, frequency: 'Every 10 min' },
    { stage: 'Koja Stage', number: '17', destination: 'Thika Road', sacco: 'KBS', fare: 50, duration: 25, frequency: 'Every 5 min' },
    { stage: 'Koja Stage', number: '237', destination: 'Thika', sacco: 'Super Metro', fare: 120, duration: 50, frequency: 'Every 8 min' },
    { stage: 'Muthurwa Stage', number: '32', destination: 'Kasarani', sacco: 'KBS', fare: 60, duration: 35, frequency: 'Every 10 min' },
    { stage: 'Mombasa CBD Stage', number: 'M1', destination: 'Nyali', sacco: 'Mombasa Raha', fare: 50, duration: 20, frequency: 'Every 8 min' },
    { stage: 'Mombasa CBD Stage', number: 'M4', destination: 'Bamburi', sacco: 'Coast Bus', fare: 60, duration: 25, frequency: 'Every 10 min' },
    { stage: 'Kisumu Bus Park', number: 'K1', destination: 'Ahero', sacco: 'Kisumu Sacco', fare: 100, duration: 35, frequency: 'Every 15 min' },
    { stage: 'Nakuru Stage', number: 'N3', destination: 'Naivasha', sacco: 'Mololine', fare: 200, duration: 60, frequency: 'Every 20 min' },
    { stage: 'Eldoret Stage', number: 'E2', destination: 'Iten', sacco: 'North Rift', fare: 150, duration: 45, frequency: 'Every 20 min' },
  ];

  const routes: MatatuRouteRecord[] = seedRoutes.map((r, idx) => {
    const stage = stages.find((s) => s.name === r.stage) || stages[0];
    return {
      id: `route-${idx + 1}`,
      routeNumber: r.number,
      saccoName: r.sacco,
      originStageId: stage.id,
      destination: r.destination,
      estimatedFare: r.fare,
      estimatedDuration: r.duration,
      operatingHours: '05:00-23:00',
      frequency: r.frequency,
      isActive: true,
    };
  });

  const reviews: ReviewRecord[] = [
    { id: 'rev-1', businessId: 'biz-1', authorName: 'Wanjiku M.', rating: 5, text: 'Best selection of jackets and sneakers if you arrive early before 8 AM.', helpfulCount: 12, createdAt: new Date(Date.now() - 172800000).toISOString() },
    { id: 'rev-2', businessId: 'biz-1', authorName: 'David O.', rating: 4, text: 'Great prices for bulk buyers. Keep valuables zipped up during peak hours.', helpfulCount: 8, createdAt: new Date(Date.now() - 432000000).toISOString() },
    { id: 'rev-3', businessId: 'biz-2', authorName: 'Amina H.', rating: 5, text: 'Fresh avocados, tomatoes, and sukuma wiki every single morning at fair rates.', helpfulCount: 9, createdAt: new Date(Date.now() - 259200000).toISOString() },
    { id: 'rev-4', businessId: 'biz-3', authorName: 'Brian K.', rating: 5, text: 'Picked up hand-woven kiondo bags and beadwork directly from the makers.', helpfulCount: 6, createdAt: new Date(Date.now() - 345600000).toISOString() },
    { id: 'rev-5', businessId: 'biz-5', authorName: 'Grace A.', rating: 4, text: 'Freshly caught lake tilapia straight off the boats. Worth the morning trip.', helpfulCount: 7, createdAt: new Date(Date.now() - 518400000).toISOString() },
    { id: 'rev-6', businessId: 'biz-7', authorName: 'Samuel N.', rating: 5, text: 'Clean stalls and unbeatable prices on potatoes and cabbage from Kinangop.', helpfulCount: 5, createdAt: new Date(Date.now() - 604800000).toISOString() },
  ];

  const submissions: SubmissionRecord[] = [
    {
      id: 'sub-seed-1',
      submissionType: 'new_business',
      status: 'pending',
      submittedById: 'community-1',
      submittedByName: 'Mercy K.',
      businessId: pendingBizId,
      data: { name: 'Westlands Organic Grocer', city: 'Nairobi', address: 'Ring Road Westlands, Nairobi' },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'sub-seed-2',
      submissionType: 'matatu_stage',
      status: 'pending',
      submittedById: 'community-2',
      submittedByName: 'Peter W.',
      matatuStageId: pendingStageId,
      data: { name: 'Makongeni Phase 4 Stage', city: 'Thika', address: 'Garissa Road, Thika' },
      createdAt: new Date(Date.now() - 43200000).toISOString(),
    },
  ];

  return {
    cities,
    categories,
    businesses,
    stages,
    routes,
    reviews,
    submissions,
  };
}

const globalForMockDb = globalThis as unknown as { __smartSokoMockDb?: MockStore; __smartSokoMockDbVersion?: number };
const STORE_VERSION = 2;

export function getMockDb(): MockStore {
  if (!globalForMockDb.__smartSokoMockDb || globalForMockDb.__smartSokoMockDbVersion !== STORE_VERSION) {
    globalForMockDb.__smartSokoMockDb = buildInitialStore();
    globalForMockDb.__smartSokoMockDbVersion = STORE_VERSION;
  }
  return globalForMockDb.__smartSokoMockDb;
}
