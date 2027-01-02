const express = require('express');
const { prisma } = require('../lib/prisma');
const { Prisma } = require('@prisma/client');
const { query, validationResult } = require('express-validator');
const router = express.Router();

// GET /api/v1/search?q=&lat=&lng=&radius=&category=&page=&limit
router.get('/', [
  query('q').optional().isString().trim().isLength({ max: 200 }),
  query('lat').optional().isFloat({ min: -90, max: 90 }),
  query('lng').optional().isFloat({ min: -180, max: 180 }),
  query('radius').optional().isInt({ min: 100, max: 50000 }).default(5000),
  query('category').optional().isString().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1, max: 100000 }).default(1),
  query('limit').optional().isInt({ min: 1, max: 50 }).default(20),
  query('openNow').optional().isBoolean(),
  query('county').optional().isString().trim().isLength({ max: 100 }),
  query('city').optional().isString().trim().isLength({ max: 100 }),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { q, lat, lng, radius = '5000', category, page = '1', limit = '20', openNow, county, city } = req.query;
    if ((lat === undefined) !== (lng === undefined)) return res.status(400).json({ error: 'lat and lng must be supplied together' });
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Build where clause
    const where = { status: 'active' };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { keywords: { has: q.toLowerCase() } },
        { address: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (category) {
      const cat = await prisma.category.findUnique({ where: { slug: category } });
      if (cat) where.categoryId = cat.id;
    }

    if (county) where.county = { equals: county, mode: 'insensitive' };
    if (city) {
      const cityRecord = await prisma.city.findFirst({ where: { name: { equals: city, mode: 'insensitive' } } });
      if (cityRecord) where.cityId = cityRecord.id;
    }
    if (openNow === 'true') where.isOpenNow = true;

    // Distance filter using raw query if lat/lng provided
    let businesses = [];
    let total = 0;

    if (lat !== undefined && lng !== undefined) {
      const latF = parseFloat(lat);
      const lngF = parseFloat(lng);
      const radiusM = parseInt(radius);

      // Use a derived query to filter its distance alias; parameterize every value.
      // Clamp the cosine argument to avoid rounding errors at coincident coordinates.
      const term = q ? `%${q}%` : null;
      const distanceRows = Prisma.sql`
        SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color,
          (6371000 * acos(LEAST(1.0, GREATEST(-1.0,
            cos(radians(${latF}::double precision)) * cos(radians(b.lat)) *
            cos(radians(b.lng) - radians(${lngF}::double precision)) +
            sin(radians(${latF}::double precision)) * sin(radians(b.lat))
          )))) as distance
        FROM "Business" b
        LEFT JOIN "Category" c ON b."categoryId" = c.id
        WHERE b.status = 'active'
        ${q ? Prisma.sql`AND (b.name ILIKE ${term} OR b.address ILIKE ${term} OR b.description ILIKE ${term}
          OR b.keywords @> ARRAY[${q.toLowerCase()}]::text[])` : Prisma.empty}
        ${where.categoryId ? Prisma.sql`AND b."categoryId" = ${where.categoryId}` : Prisma.empty}
        ${county ? Prisma.sql`AND lower(b.county) = lower(${county})` : Prisma.empty}
        ${where.cityId ? Prisma.sql`AND b."cityId" = ${where.cityId}` : Prisma.empty}
        ${openNow === 'true' ? Prisma.sql`AND b."isOpenNow" = true` : Prisma.empty}
      `;
      [businesses, total] = await Promise.all([
        prisma.$queryRaw`SELECT * FROM (${distanceRows}) d
          WHERE d.distance <= ${radiusM} ORDER BY d.distance ASC, d.id ASC LIMIT ${take} OFFSET ${skip}`,
        prisma.$queryRaw`SELECT COUNT(*)::int AS total FROM (${distanceRows}) d WHERE d.distance <= ${radiusM}`
          .then(rows => Number(rows[0]?.total ?? 0)),
      ]);
    } else {
      // Regular query without geospatial
      [businesses, total] = await Promise.all([
        prisma.business.findMany({
          where,
          include: { category: true, city: true },
          skip,
          take,
          orderBy: { rating: 'desc' }
        }),
        prisma.business.count({ where })
      ]);
    }

    res.json({
      results: businesses.map(b => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        category: b.category_name || b.category?.name,
        categorySlug: b.category_slug || b.category?.slug,
        categoryColor: b.category_color || b.category?.color,
        distance: b.distance == null ? null : Math.round(b.distance),
        rating: b.rating,
        reviewCount: b.reviewCount,
        isOpenNow: b.isOpenNow,
        isVerified: b.isVerified,
        lat: b.lat,
        lng: b.lng,
        address: b.address,
        phone: b.phonePrimary,
        photos: typeof b.photos === 'string' ? JSON.parse(b.photos) : b.photos,
        coverPhoto: b.coverPhoto,
        businessHours: typeof b.businessHours === 'string' ? JSON.parse(b.businessHours) : b.businessHours,
      })),
      total,
      page: parseInt(page),
      perPage: take,
      totalPages: Math.ceil(total / take),
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/v1/search/autocomplete?q=
router.get('/autocomplete', [
  query('q').isString().trim().isLength({ min: 2, max: 200 }),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { q } = req.query;

    const [businesses, cities, stages] = await Promise.all([
      prisma.business.findMany({
        where: {
          status: 'active',
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { keywords: { has: q.toLowerCase() } },
          ]
        },
        select: { id: true, name: true, slug: true, category: { select: { name: true, slug: true } } },
        take: 5,
      }),
      prisma.city.findMany({
        where: { name: { contains: q, mode: 'insensitive' } },
        select: { id: true, name: true, county: true },
        take: 3,
      }),
      prisma.matatuStage.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { commonNames: { has: q } },
          ]
        },
        select: { id: true, name: true, address: true },
        take: 3,
      }),
    ]);

    res.json({
      businesses: businesses.map(b => ({ ...b, type: 'business' })),
      cities: cities.map(c => ({ ...c, type: 'city' })),
      stages: stages.map(s => ({ ...s, type: 'matatu_stage' })),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
