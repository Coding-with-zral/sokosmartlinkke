const express = require('express');
const { prisma } = require('../lib/prisma');
const { query, body, validationResult } = require('express-validator');
const router = express.Router();

// GET /api/v1/matatu/stages/nearby
router.get('/stages/nearby', [
  query('lat').isFloat({ min: -90, max: 90 }),
  query('lng').isFloat({ min: -180, max: 180 }),
  query('radius').optional().isInt({ min: 100, max: 50000 }).default(5000),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { lat, lng, radius = '5000' } = req.query;
    const latF = parseFloat(lat);
    const lngF = parseFloat(lng);
    const radiusM = parseInt(radius);

    const stages = await prisma.$queryRaw`
      SELECT * FROM (
        SELECT s.*,
          (6371000 * acos(LEAST(1.0, GREATEST(-1.0,
            cos(radians(${latF}::double precision)) * cos(radians(s.lat)) *
            cos(radians(s.lng) - radians(${lngF}::double precision)) +
            sin(radians(${latF}::double precision)) * sin(radians(s.lat))
          )))) as distance
        FROM "MatatuStage" s
        WHERE s."isActive" = true
      ) d
      WHERE d.distance <= ${radiusM}
      ORDER BY d.distance ASC, d.id ASC
    `;

    const stageIds = stages.map(s => s.id);
    const routes = stageIds.length ? await prisma.matatuRoute.findMany({
      where: { originStageId: { in: stageIds }, isActive: true },
    }) : [];

    const stagesWithRoutes = stages.map(s => ({
      ...s,
      distance: Math.round(s.distance),
      routes: routes.filter(r => r.originStageId === s.id).map(r => ({
        id: r.id,
        routeNumber: r.routeNumber,
        saccoName: r.saccoName,
        destination: r.destination,
        estimatedFare: r.estimatedFare,
        estimatedDuration: r.estimatedDuration,
        frequency: r.frequency,
      })),
    }));

    res.json({ results: stagesWithRoutes });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/matatu/stages/:id
router.get('/stages/:id', async (req, res, next) => {
  try {
    const stage = await prisma.matatuStage.findUnique({
      where: { id: req.params.id },
      include: {
        routes: { where: { isActive: true } },
        city: true,
      }
    });

    if (!stage) return res.status(404).json({ error: 'Stage not found' });

    res.json({
      ...stage,
      facilities: typeof stage.facilities === 'string' ? JSON.parse(stage.facilities) : stage.facilities,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/matatu/routes
router.get('/routes', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    if (!from) return res.status(400).json({ error: 'from (originStageId) is required' });

    const where = { originStageId: from, isActive: true };
    if (to) where.destination = { contains: to, mode: 'insensitive' };

    const routes = await prisma.matatuRoute.findMany({
      where,
      include: { originStage: { select: { name: true, lat: true, lng: true } } },
      orderBy: { estimatedFare: 'asc' },
    });

    res.json({ results: routes });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/matatu/stages (crowdsourced submission)
router.post('/stages', [
  body('name').trim().isLength({ min: 2, max: 200 }),
  body('lat').isFloat(),
  body('lng').isFloat(),
  body('address').optional().trim(),
  body('county').trim(),
  body('stageType').optional().isIn(['terminal', 'stage', 'stop']),
  body('commonNames').optional().isArray(),
  body('facilities').optional().isObject(),
  body('operatingHours').optional().trim(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { submittedById, ...stageData } = req.body;

    // Create stage as pending
    const stage = await prisma.matatuStage.create({
      data: {
        ...stageData,
        isActive: false, // Requires admin approval
      }
    });

    // Create user submission record
    await prisma.userSubmission.create({
      data: {
        submissionType: 'matatu_stage',
        status: 'pending',
        submittedById,
        matatuStageId: stage.id,
        data: JSON.stringify(stageData),
      }
    });

    res.status(201).json({
      message: 'Matatu stage submitted for review. Thank you for contributing!',
      stage: { id: stage.id, name: stage.name, status: 'pending' }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/matatu/routes
router.post('/routes', [
  body('routeNumber').trim().isLength({ min: 1, max: 20 }),
  body('originStageId').isUUID(),
  body('destination').trim().isLength({ min: 2 }),
  body('saccoName').optional().trim(),
  body('estimatedFare').optional().isFloat(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const route = await prisma.matatuRoute.create({ data: req.body });
    res.status(201).json(route);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
