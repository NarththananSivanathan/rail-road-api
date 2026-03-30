const request = require('supertest');
const app = require('../src/app');

require("dotenv").config();

describe('Auth + Stations', () => {
    let adminToken;

    it('login admin2@example.com', async () => {
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'admin2@example.com', password: process.env.PASSWORD_ADMIN });
        expect(res.status).toBe(200);
        expect(res.body.token).toBeTruthy();
        adminToken = res.body.token;
    });

    it('create station (201)', async () => {
        const res = await request(app)
            .post('/stations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Test Jest', open_hour: '06:00', close_hour: '22:00' });
        expect([201, 409]).toContain(res.status); // 409 si déjà créée
    });

    it('list stations (200)', async () => {
        const res = await request(app).get('/stations?sort=name&order=asc&limit=5');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });
});
