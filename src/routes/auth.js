const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma');

const { validate } = require('../middleware/validate');     // <- middleware Joi
const AuthSchema = require('../validation/auth');           // <- schémas Joi

const router = express.Router();

const SAFE_USER_SELECT = {
    id: true,
    email: true,
    pseudo: true,
    role: true,
    createdAt: true,
    updatedAt: true,
};

function signToken(payload) {
    const secret = process.env.JWT_SECRET;
    return jwt.sign(payload, secret, { expiresIn: '1h' });
}

// POST /auth/register (public)
router.post('/register', validate(AuthSchema.register), async (req, res, next) => {
    try {
        const { email, pseudo, password } = req.body;

        const exists = await prisma.user.findUnique({ where: { email } });
        if (exists) return res.status(409).json({ error: 'Email already in use' });

        const hashed = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: { email, pseudo, password: hashed, role: 'user' },
            select: SAFE_USER_SELECT,
        });

        const token = signToken({ sub: user.id, role: user.role });
        return res.status(201).json({ user, token });
    } catch (e) {
        if (e?.code === 'P2002') return res.status(409).json({ error: 'Email already in use' });
        next(e);
    }
});

// POST /auth/login (public)
router.post('/login', validate(AuthSchema.login), async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const found = await prisma.user.findUnique({ where: { email } });
        if (!found) return res.status(401).json({ error: 'Invalid credentials' });

        const ok = await bcrypt.compare(password, found.password);
        if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

        const user = {
            id: found.id,
            email: found.email,
            pseudo: found.pseudo,
            role: found.role,
            createdAt: found.createdAt,
            updatedAt: found.updatedAt,
        };

        const token = signToken({ sub: user.id, role: user.role });
        return res.json({ user, token });
    } catch (e) {
        next(e);
    }
});

module.exports = router;