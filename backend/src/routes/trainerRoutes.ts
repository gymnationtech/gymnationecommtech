import { Router } from 'express';
import { prisma } from '../config/db.js';
import { requireAdminAuth } from '../middlewares/authMiddleware.js';

const router = Router();

// Public: list active trainers
router.get('/trainers', async (_req, res, next) => {
  try {
    const trainers = await prisma.trainer.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ success: true, data: trainers });
  } catch (err) {
    next(err);
  }
});

// Admin: list all trainers
router.get('/admin/trainers', requireAdminAuth, async (_req, res, next) => {
  try {
    const trainers = await prisma.trainer.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ success: true, data: trainers });
  } catch (err) {
    next(err);
  }
});

// Admin: create trainer
router.post('/admin/trainers', requireAdminAuth, async (req, res, next) => {
  try {
    const {
      name,
      role,
      experience = '',
      specialization = '',
      certifications = null,
      photoUrl = '',
      bio = null,
      instagram = null,
      sortOrder = 0,
      isActive = true,
    } = req.body;

    if (!name || !role) {
      return res.status(400).json({ success: false, message: 'Name and role are required.' });
    }

    const trainer = await prisma.trainer.create({
      data: {
        name: String(name).trim(),
        role: String(role).trim(),
        experience: String(experience || '').trim(),
        specialization: String(specialization || '').trim(),
        certifications: certifications ? String(certifications).trim() : null,
        photoUrl: String(photoUrl || '').trim(),
        bio: bio ? String(bio).trim() : null,
        instagram: instagram ? String(instagram).trim() : null,
        sortOrder: Number(sortOrder) || 0,
        isActive: Boolean(isActive),
      },
    });

    res.status(201).json({ success: true, data: trainer });
  } catch (err) {
    next(err);
  }
});

// Admin: update trainer
router.put('/admin/trainers/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const {
      name,
      role,
      experience,
      specialization,
      certifications,
      photoUrl,
      bio,
      instagram,
      sortOrder,
      isActive,
    } = req.body;

    const trainer = await prisma.trainer.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(role !== undefined && { role: String(role).trim() }),
        ...(experience !== undefined && { experience: String(experience).trim() }),
        ...(specialization !== undefined && { specialization: String(specialization).trim() }),
        ...(certifications !== undefined && {
          certifications: certifications ? String(certifications).trim() : null,
        }),
        ...(photoUrl !== undefined && { photoUrl: String(photoUrl).trim() }),
        ...(bio !== undefined && { bio: bio ? String(bio).trim() : null }),
        ...(instagram !== undefined && {
          instagram: instagram ? String(instagram).trim() : null,
        }),
        ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) || 0 }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    res.json({ success: true, data: trainer });
  } catch (err) {
    next(err);
  }
});

// Admin: delete trainer
router.delete('/admin/trainers/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await prisma.trainer.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, message: 'Trainer deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
