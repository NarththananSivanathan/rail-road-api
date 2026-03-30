const express = require('express');
const prisma = require('../prisma');
const { requireAuth, isRole } = require('../middleware/auth');
const { validateBody, validateQuery, validateParams } = require('../middleware/validate');
const TrainSchema = require('../validation/trains');
const Joi = require('joi');

const router = express.Router();

const SAFE_TRAIN_SELECT = {
    id: true,
    name: true,
    time_of_departure: true,
    start_station: { select: { id: true, name: true } },
    end_station:   { select: { id: true, name: true } },
    createdAt: true,
    updatedAt: true,
};

// GET /trains (public) + tri/limit
router.get(
    '/',
    validateQuery(TrainSchema.listQuery),
    async (req, res, next) => {
        try {
            const { sort, order, limit } = req.query;
            const orderBy =
                sort === 'date' ? { time_of_departure: order } :
                    sort === 'start_station' ? { start_station: { name: order } } :
                        { end_station: { name: order } };

            const trains = await prisma.train.findMany({
                take: Number(limit),
                orderBy,
                select: SAFE_TRAIN_SELECT,
            });
            res.json(trains);
        } catch (e) { next(e); }
    }
);

// GET /trains/:id (public)
router.get(
    '/:id',
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            const train = await prisma.train.findUnique({ where: { id }, select: SAFE_TRAIN_SELECT });
            if (!train) return res.status(404).json({ error: 'Not found' });
            res.json(train);
        } catch (e) { next(e); }
    }
);

// POST /trains (admin)
router.post(
    '/',
    requireAuth, isRole('admin'),
    validateBody(TrainSchema.create),
    async (req, res, next) => {
        try {
            // Vérifie que les stations existent
            const [start, end] = await Promise.all([
                prisma.trainStation.findUnique({ where: { id: req.body.startStationId } }),
                prisma.trainStation.findUnique({ where: { id: req.body.endStationId } }),
            ]);
            if (!start || !end) return res.status(400).json({ error: 'Invalid startStationId or endStationId' });

            const created = await prisma.train.create({ data: req.body });
            res.status(201).json(created);
        } catch (e) { next(e); }
    }
);

// PATCH /trains/:id (admin)
router.patch(
    '/:id',
    requireAuth, isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    validateBody(TrainSchema.update),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);

            // si on change des stations, revalider qu’elles existent
            if (req.body.startStationId || req.body.endStationId) {
                const startId = req.body.startStationId ?? undefined;
                const endId   = req.body.endStationId ?? undefined;

                if (startId) {
                    const s = await prisma.trainStation.findUnique({ where: { id: startId } });
                    if (!s) return res.status(400).json({ error: 'Invalid startStationId' });
                }
                if (endId) {
                    const eS = await prisma.trainStation.findUnique({ where: { id: endId } });
                    if (!eS) return res.status(400).json({ error: 'Invalid endStationId' });
                }
                if (startId && endId && startId === endId) {
                    return res.status(400).json({ error: 'startStationId cannot equal endStationId' });
                }
            }

            const updated = await prisma.train.update({ where: { id }, data: req.body });
            res.json(updated);
        } catch (e) {
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            next(e);
        }
    }
);

// DELETE /trains/:id (admin)
router.delete(
    '/:id',
    requireAuth, isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            await prisma.train.delete({ where: { id } });
            res.status(204).end();
        } catch (e) {
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            next(e);
        }
    }
);

module.exports = router;