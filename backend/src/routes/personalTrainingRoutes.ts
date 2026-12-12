import { Router } from 'express';
import { z } from 'zod';
import { AdminRole, LeadStatus } from '@prisma/client';
import { prisma } from '../config/db.js';
import { requireAdminAuth, requireRole } from '../middlewares/authMiddleware.js';
import { sensitiveOpsRateLimiter } from '../middlewares/security.js';
import { validateBody } from '../middlewares/validate.js';

const ptEnquiryCreateSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(120),
  phone: z.string().trim().min(10, 'Please enter a valid 10-digit mobile number').max(20),
  coachName: z.string().trim().min(1, 'Coach name is required').max(120),
  tier: z.string().trim().default('Personal Training'),
  duration: z.string().trim().default('3 Months'),
  price: z.number().min(0).default(0),
  message: z.string().trim().max(1500).nullable().optional(),
});

const ptEnquiryUpdateSchema = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  notes: z.string().trim().max(1500).nullable().optional(),
});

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

// ================= PERSONAL TRAINING ENQUIRIES =================

// Public: submit PT enquiry from modal
router.post(
  '/personal-training/enquiries',
  sensitiveOpsRateLimiter,
  validateBody(ptEnquiryCreateSchema),
  async (req, res, next) => {
    try {
      const { name, phone, coachName, tier, duration, price, message } = req.body;
      const enquiry = await prisma.personalTrainingEnquiry.create({
        data: {
          name,
          phone,
          coachName,
          tier,
          duration,
          price: Number(price) || 0,
          message: message || null,
          status: LeadStatus.NEW,
        },
      });
      res.status(201).json({
        success: true,
        data: enquiry,
        message: `Thank you! Your PT enquiry for Coach ${coachName} has been submitted.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

const ptStaffGuard = [requireAdminAuth, requireRole(AdminRole.SUPER_ADMIN, AdminRole.MANAGER, AdminRole.STAFF)];

// Admin: list PT enquiries with status counts & filters
router.get('/admin/personal-training/enquiries', ...ptStaffGuard, async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const where: any = {};
    if (status && status !== 'ALL' && Object.values(LeadStatus).includes(status as LeadStatus)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { coachName: { contains: search, mode: 'insensitive' } },
        { tier: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [enquiries, groupedCounts] = await Promise.all([
      prisma.personalTrainingEnquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.personalTrainingEnquiry.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    const statusCounts: Record<string, number> = { ALL: 0 };
    for (const row of groupedCounts) {
      statusCounts[row.status] = row._count.status;
      statusCounts.ALL += row._count.status;
    }

    res.json({ success: true, data: { enquiries, statusCounts } });
  } catch (err) {
    next(err);
  }
});

// Admin: update PT enquiry status / notes
router.patch(
  '/admin/personal-training/enquiries/:id',
  ...ptStaffGuard,
  validateBody(ptEnquiryUpdateSchema),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const { status, notes } = req.body;
      const updated = await prisma.personalTrainingEnquiry.update({
        where: { id },
        data: {
          ...(status !== undefined && { status }),
          ...(notes !== undefined && { notes }),
        },
      });
      res.json({ success: true, data: updated, message: 'PT enquiry updated.' });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: delete PT enquiry
router.delete('/admin/personal-training/enquiries/:id', ...ptStaffGuard, async (req, res, next) => {
  try {
    await prisma.personalTrainingEnquiry.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, message: 'PT enquiry deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
