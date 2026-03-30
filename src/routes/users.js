const express = require('express');
const Joi = require('joi');
const prisma = require('../prisma');
const bcrypt = require('bcrypt');
const { requireAuth, isRole } = require('../middleware/auth');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const UserSchema = require('../validation/users');

const router = express.Router();

const SAFE_USER_SELECT = {
    id: true,
    email: true,
    pseudo: true,
    role: true,
    createdAt: true,
    updatedAt: true,
};


// GET /users
router.get(
    '/',
    requireAuth, isRole('admin'),
    validateQuery(UserSchema.listQuery),
    async (req, res, next) => {
        try {
            const { limit, sort, order } = req.query;

            const prismaQuery = {
                select: SAFE_USER_SELECT,
            };

            // limit -> take (uniquement si fourni)
            if (typeof limit !== 'undefined') {
                const take = Number(limit);
                if (!Number.isNaN(take) && take > 0) prismaQuery.take = take;
            }

            // Tri optionnel
            if (sort) {
                const allowed = { email: 'email', pseudo: 'pseudo', createdAt: 'createdAt', updatedAt: 'updatedAt' };
                const key = allowed[sort] || 'createdAt';
                const dir = order === 'desc' ? 'desc' : 'asc';
                prismaQuery.orderBy = { [key]: dir };
            }

            const users = await prisma.user.findMany(prismaQuery);
            res.json(users);
        } catch (e) { next(e); }
    }
);


// GET /users/:id
router.get(
    '/:id',
    requireAuth,
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);

            // Règle d’accès : admin/employee → OK pour n’importe qui
            // Sinon, seul l’utilisateur lui-même peut lire
            if (!['admin', 'employee'].includes(req.user.role) && req.user.id !== id) {
                return res.status(403).json({ error: 'Forbidden' });
            }

            const user = await prisma.user.findUnique({ where: { id }, select: SAFE_USER_SELECT });
            if (!user) return res.status(404).json({ error: 'Not found' });
            res.json(user);
        } catch (e) { next(e); }
    }
);


// PATCH /users/:id
router.patch(
    '/:id',
    requireAuth, isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    validateBody(UserSchema.updateByAdmin),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            const data = { ...req.body };

            const updated = await prisma.user.update({
                where: { id },
                data,
                select: SAFE_USER_SELECT,
            });

            res.json(updated);
        } catch (e) {
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            if (e?.code === 'P2002') return res.status(409).json({ error: 'Email already in use' });
            next(e);
        }
    }
);


// PATCH /users/:id/self
router.patch(
    '/:id/self',
    requireAuth,
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    validateBody(UserSchema.updateSelf),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (req.user.id !== id) return res.status(403).json({ error: 'Forbidden' });

            const data = {};
            if (req.body.pseudo) data.pseudo = req.body.pseudo;
            if (req.body.email) data.email = req.body.email;
            if (req.body.password) data.password = await bcrypt.hash(req.body.password, 10);

            const updated = await prisma.user.update({
                where: { id },
                data,
                select: SAFE_USER_SELECT,
            });

            res.json(updated);
        } catch (e) {
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            if (e?.code === 'P2002') return res.status(409).json({ error: 'Email already in use' });
            next(e);
        }
    }
);

// DELETE /users/:id (admin)
router.delete(
    '/:id',
    requireAuth, isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            await prisma.user.delete({ where: { id } });
            res.status(204).end();
        } catch (e) {
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            next(e);
        }
    }
);

module.exports = router;