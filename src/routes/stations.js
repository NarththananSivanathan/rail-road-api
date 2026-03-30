const express = require('express');
const prisma = require('../prisma');
const Joi = require('joi');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');

const { requireAuth, isRole } = require('../middleware/auth');
const { validateQuery, validateParams } = require('../middleware/validate');
const StationSchema = require('../validation/stations');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

// s'assure que le dossier existe (utile en dev)
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// on stocke le fichier dans la RAM (buffer), puis sharp écrit en 200x200
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
    fileFilter: (req, file, cb) => {
        const ok = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.mimetype);
        if (!ok) return cb(new Error('Invalid image type'));
        cb(null, true);
    },
});

function randomName(ext = '.png') {
    return `${crypto.randomBytes(16).toString('hex')}${ext}`;
}

async function saveResized200(file) {
    // détermine l’extension selon mimetype
    const ext = file.mimetype === 'image/png' ? '.png'
        : file.mimetype === 'image/webp' ? '.webp'
            : '.jpg';
    const filename = randomName(ext);
    const outPath = path.join(uploadsDir, filename);

    // redimensionne 200x200 (cover, carré)
    const img = sharp(file.buffer).resize(200, 200, { fit: 'cover' });

    // param encode selon type
    if (ext === '.png') await img.png({ compressionLevel: 9 }).toFile(outPath);
    else if (ext === '.webp') await img.webp({ quality: 85 }).toFile(outPath);
    else await img.jpeg({ quality: 85 }).toFile(outPath);

    // URL publique (servie par app.use('/uploads', express.static(...)))
    return `/uploads/${filename}`;
}

/** Valide le body côté serveur dans le cas multipart OU JSON.
 *  - Pour multipart, req.body contient des champs texte (name, open_hour, close_hour).
 *  - Pour JSON, c’est pareil.
 *  On applique le schéma Joi passé en paramètre.
 */
async function validateStationBody(req, _res, next, schema) {
    try {
        // on ne valide QUE les champs business (pas l’image ici)
        const payload = {
            name: req.body?.name,
            open_hour: req.body?.open_hour,
            close_hour: req.body?.close_hour,
        };
        const value = await schema.validateAsync(payload, { abortEarly: false, stripUnknown: true });
        // on remplace req.body par la version nettoyée/validée
        req.body = value;
        next();
    } catch (err) {
        if (err.isJoi) {
            return next({
                status: 400,
                message: 'ValidationError',
                details: err.details.map(d => ({ path: d.path.join('.') || d.context?.key, message: d.message })),
            });
        }
        next(err);
    }
}

// GET /stations  (public)

router.get(
    '/',
    validateQuery(StationSchema.listQuery),
    async (req, res, next) => {
        try {
            const { sort, order, limit } = req.query;

            const prismaQuery = {
                select: { id: true, name: true, open_hour: true, close_hour: true, image: true },
            };

            if (typeof limit !== 'undefined') {
                const take = Number(limit);
                if (!Number.isNaN(take) && take > 0) prismaQuery.take = take;
            }

            if (sort) {
                const sortMap = { name: 'name', open_hour: 'open_hour', close_hour: 'close_hour' };
                const key = sortMap[sort] || 'name';
                const dir = order === 'desc' ? 'desc' : 'asc';
                prismaQuery.orderBy = { [key]: dir };
            }

            const stations = await prisma.trainStation.findMany(prismaQuery);
            res.json(stations);
        } catch (e) {
            next(e);
        }
    }
);

// GET /stations/:id (public)
router.get(
    '/:id',
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            const station = await prisma.trainStation.findUnique({
                where: { id },
                select: { id: true, name: true, open_hour: true, close_hour: true, image: true },
            });
            if (!station) return res.status(404).json({ error: 'Not found' });
            res.json(station);
        } catch (e) {
            next(e);
        }
    }
);


//  POST /stations (admin)
router.post(
    '/',
    requireAuth,
    isRole('admin'),
    upload.single('image'), // optionnel
    async (req, res, next) => {
        // 1) Valider les champs (name/open_hour/close_hour)
        await validateStationBody(req, res, next, StationSchema.create);
    },
    async (req, res, next) => {
        try {
            // 2) Si une image a été uploadée → resize & save
            let imageUrl = null;
            if (req.file) {
                try {
                    imageUrl = await saveResized200(req.file);
                } catch (err) {
                    // erreur liée à l’image => 400
                    return res.status(400).json({ error: 'Invalid image' });
                }
            }

            const station = await prisma.trainStation.create({
                data: { ...req.body, image: imageUrl },
                select: { id: true, name: true, open_hour: true, close_hour: true, image: true },
            });
            res.status(201).json(station);
        } catch (e) {
            if (e?.code === 'P2002') return res.status(409).json({ error: 'Station name already exists' });
            next(e);
        }
    }
);

// PATCH /stations/:id (admin)
router.patch(
    '/:id',
    requireAuth,
    isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    upload.single('image'),
    async (req, res, next) => {
        await validateStationBody(req, res, next, StationSchema.update);
    },
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);

            const data = { ...req.body };

            if (req.file) {
                try {
                    data.image = await saveResized200(req.file);
                } catch (_err) {
                    return res.status(400).json({ error: 'Invalid image' });
                }
            }

            const station = await prisma.trainStation.update({
                where: { id },
                data,
                select: { id: true, name: true, open_hour: true, close_hour: true, image: true },
            });
            res.json(station);
        } catch (e) {
            if (e?.code === 'P2002') return res.status(409).json({ error: 'Station name already exists' });
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            next(e);
        }
    }
);

// DELETE /stations/:id (admin)
router.delete(
    '/:id',
    requireAuth,
    isRole('admin'),
    validateParams(Joi.object({ id: Joi.number().integer().positive().required() })),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            await prisma.trainStation.delete({ where: { id } });
            return res.status(204).end();
        } catch (e) {
            if (e?.code === 'P2003') return res.status(409).json({ error: 'Station is referenced by some Train(s)' });
            if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
            next(e);
        }
    }
);

module.exports = router;
