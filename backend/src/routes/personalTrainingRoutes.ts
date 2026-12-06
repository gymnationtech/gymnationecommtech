import { Router } from 'express';
import { prisma } from '../config/db.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public: list active personal training packages
router.get('/personal-training', async (_req, res, next) => {
  try {
    const packages = await prisma.personalTrainingPackage.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
});

// Admin: list all personal training packages
router.get('/admin/personal-training', requireAdminAuth, async (_req, res, next) => {
  try {
    const packages = await prisma.personalTrainingPackage.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
});

// Admin: create personal training package
router.post('/admin/personal-training', requireAdminAuth, async (req, res, next) => {
  try {
    const {
      tier,
      trainerName,
      price1m = 0,
      price3m = 0,
      price6m = 0,
      price12m = 0,
      isPopular = false,
      sortOrder = 0,
      isActive = true,
    } = req.body;

    if (!tier || !trainerName) {
      return res.status(400).json({ success: false, message: 'Tier and trainerName are required.' });
    }

    const pkg = await prisma.personalTrainingPackage.create({
      data: {
        tier: String(tier).trim(),
        trainerName: String(trainerName).trim(),
        price1m: Number(price1m) || 0,
        price3m: Number(price3m) || 0,
        price6m: Number(price6m) || 0,
        price12m: Number(price12m) || 0,
        isPopular: Boolean(isPopular),
        sortOrder: Number(sortOrder) || 0,
        isActive: Boolean(isActive),
      },
    });

    res.status(201).json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
});

// Admin: update personal training package
router.put('/admin/personal-training/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const {
      tier,
      trainerName,
      price1m,
      price3m,
      price6m,
      price12m,
      isPopular,
      sortOrder,
      isActive,
    } = req.body;

    const pkg = await prisma.personalTrainingPackage.update({
      where: { id },
      data: {
        ...(tier !== undefined && { tier: String(tier).trim() }),
        ...(trainerName !== undefined && { trainerName: String(trainerName).trim() }),
        ...(price1m !== undefined && { price1m: Number(price1m) || 0 }),
        ...(price3m !== undefined && { price3m: Number(price3m) || 0 }),
        ...(price6m !== undefined && { price6m: Number(price6m) || 0 }),
        ...(price12m !== undefined && { price12m: Number(price12m) || 0 }),
        ...(isPopular !== undefined && { isPopular: Boolean(isPopular) }),
        ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) || 0 }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    res.json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
});

// Admin: delete personal training package
router.delete('/admin/personal-training/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await prisma.personalTrainingPackage.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, message: 'Personal training package deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
