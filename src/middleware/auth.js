const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const [, token] = header.split(' ');
    if (!token) return res.status(401).json({ error: 'Missing token' });

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { id: payload.sub, role: payload.role };
        return next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.user) return next({ status: 401, message: 'Unauthenticated' });
        if (!roles.includes(req.user.role)) return next({ status: 403, message: 'Forbidden' });
        next();
    };
}

function isSelfOrRole(paramId = 'id', ...roles) {
    return (req, _res, next) => {
        const targetId = Number(req.params[paramId]);
        if (req.user?.id === targetId) return next();
        if (roles.includes(req.user?.role)) return next();
        return next({ status: 403, message: 'Forbidden' });
    };
}

function isRole(...roles) {
    return (req, _res, next) => {
        if (roles.includes(req.user?.role)) return next();
        return next({ status: 403, message: 'Forbidden' });
    };
}

module.exports = { requireAuth, requireRole, isSelfOrRole, isRole };
