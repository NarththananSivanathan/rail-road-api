const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

const usersRoutes = require('./routes/users');
const authRoutes = require('./routes/auth');
const stationsRoutes = require('./routes/stations');
const trainsRoutes = require('./routes/trains');
const bookingsRoutes = require('./routes/bookings');

const { requireAuth } = require('./middleware/auth');
const prisma = require('./prisma');
const bcrypt = require('bcrypt');

const swaggerUi = require('swagger-ui-express');
let openapiDoc = null;
try {
    // essaie openapi.yaml à la racine
    const YAML = require('yamljs');
    const yamlPathRoot = path.join(__dirname, '..', 'openapi.yaml');
    const yamlPathDocs = path.join(__dirname, 'docs', 'openapi.yaml');
    if (require('fs').existsSync(yamlPathRoot)) {
        openapiDoc = YAML.load(yamlPathRoot);
    } else if (require('fs').existsSync(yamlPathDocs)) {
        openapiDoc = YAML.load(yamlPathDocs);
    }
} catch (_) {

}
if (!openapiDoc) {
    // fallback JSON
    try {
        // d’abord ./docs/openapi.json
        openapiDoc = require('./docs/openapi.json');
    } catch (_) {
        // puis ../docs/openapi.json
        try {
            openapiDoc = require('../docs/openapi.json');
        } catch (_) {
            openapiDoc = null;
        }
    }
}

const app = express();

// Sécurité / Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Fichiers statiques (uploads)
const uploadsDir = path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Routes de l’API
app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
app.use('/stations', stationsRoutes);
app.use('/trains', trainsRoutes);
app.use('/bookings', bookingsRoutes);

// Docs Swagger à /docs (seulement si un doc est dispo)
if (openapiDoc) {
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));
}

// ---------- Routes /me ----------
app.get('/me', requireAuth, (req, res) => {
    res.json({ id: req.user.id, role: req.user.role });
});

app.patch('/me', requireAuth, async (req, res, next) => {
    try {
        const data = {};
        if (req.body.pseudo) data.pseudo = req.body.pseudo;
        if (req.body.password) data.password = await bcrypt.hash(req.body.password, 10);

        const updated = await prisma.user.update({
            where: { id: req.user.id },
            data,
            select: { id: true, email: true, pseudo: true, role: true, createdAt: true, updatedAt: true },
        });
        res.json(updated);
    } catch (e) {
        next(e);
    }
});

app.delete('/me', requireAuth, async (req, res, next) => {
    try {
        await prisma.user.delete({ where: { id: req.user.id } });
        res.status(204).end();
    } catch (e) {
        next(e);
    }
});

// ---------- 404 (optionnel) ----------
app.use((req, res, _next) => {
    res.status(404).json({ error: 'Not Found' });
});

// ---------- Handler d’erreurs ----------
app.use((err, _req, res, _next) => {
    const status = err?.status || 500;
    const message = err?.message || 'Internal Server Error';
    if (status >= 500) console.error(err);
    res.status(status).json({ error: message });
});

module.exports = app;
