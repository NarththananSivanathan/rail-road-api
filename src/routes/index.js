const { Router } = require('express');

const router = Router();

// Route santé (health check)
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'rail-road-api',
        version: '0.1.0'
    });
});

module.exports = router;
