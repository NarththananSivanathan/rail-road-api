const express = require('express');
const prisma = require('../prisma');
const { randomUUID } = require('crypto');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /bookings  (user connecté)  body: { trainId }
router.post('/', requireAuth, async (req, res, next) => {
    try {
        const trainId = Number(req.body.trainId);
        if (!Number.isInteger(trainId)) {
            return res.status(400).json({ error: 'trainId must be integer' });
        }

        const train = await prisma.train.findUnique({ where: { id: trainId } });
        if (!train) return res.status(400).json({ error: 'Invalid trainId' });

        const booking = await prisma.booking.create({
            data: {
                code: randomUUID(),
                userId: req.user.id,
                trainId,
            },
            select: {
                id: true, code: true, status: true, createdAt: true,
                train: { select: { id: true, name: true, time_of_departure: true } },
            },
        });

        res.status(201).json(booking);
    } catch (e) { next(e); }
});

// GET /bookings/me  (user connecté) — ses billets
router.get('/me', requireAuth, async (req, res, next) => {
    try {
        const list = await prisma.booking.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true, code: true, status: true, createdAt: true, validatedAt: true,
                train: { select: { id: true, name: true, time_of_departure: true } },
            },
        });
        res.json(list);
    } catch (e) { next(e); }
});

// GET /bookings/:code  (employee/admin) — contrôler un billet
router.get('/:code', requireAuth, requireRole('employee', 'admin'), async (req, res, next) => {
    try {
        const booking = await prisma.booking.findUnique({
            where: { code: req.params.code },
            select: {
                id: true, code: true, status: true, createdAt: true, validatedAt: true,
                user: { select: { id: true, email: true, pseudo: true } },
                train: { select: { id: true, name: true, time_of_departure: true } },
            },
        });
        if (!booking) return res.status(404).json({ error: 'Not found' });
        res.json(booking);
    } catch (e) { next(e); }
});

// POST /bookings/:code/validate  (employee/admin) — valider
router.post('/:code/validate', requireAuth, requireRole('employee', 'admin'), async (req, res, next) => {
    try {
        const existing = await prisma.booking.findUnique({ where: { code: req.params.code } });
        if (!existing) return res.status(404).json({ error: 'Not found' });

        if (existing.status !== 'valid') {
            return res.status(400).json({ error: `Cannot validate booking with status=${existing.status}` });
        }

        const updated = await prisma.booking.update({
            where: { code: req.params.code },
            data: { status: 'used', validatedAt: new Date() },
            select: { id: true, code: true, status: true, validatedAt: true },
        });

        res.json(updated);
    } catch (e) { next(e); }
});

module.exports = router;