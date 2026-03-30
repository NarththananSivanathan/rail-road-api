// tests/trains.test.js
const request = require('supertest');
const app = require('../src/app');

require("dotenv").config();

let adminToken;

async function login(email, password) {
    const r = await request(app).post('/auth/login').send({ email, password });
    return r.body.token;
}

describe('Trains', () => {
    let sA, sB;      // stations
    let trainId;

    beforeAll(async () => {
        adminToken = await login('admin2@example.com', process.env.PASSWORD_ADMIN);

        // s’assure d’avoir 2 stations existantes pour les tests
        const s1 = await request(app)
            .post('/stations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: `Sta-A-${Date.now()}`, open_hour: '06:00', close_hour: '21:00' });
        const s2 = await request(app)
            .post('/stations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: `Sta-B-${Date.now()}`, open_hour: '07:00', close_hour: '22:00' });

        sA = s1.body.id;
        sB = s2.body.id;
    });

    test('List public (sort + limit)', async () => {
        const r = await request(app).get('/trains?sort=date&order=asc&limit=10');
        expect(r.status).toBe(200);
        expect(Array.isArray(r.body)).toBe(true);
    });

    test('Create requires admin (401/403)', async () => {
        // 401
        let r = await request(app).post('/trains').send({
            name: 'Hack',
            time_of_departure: new Date().toISOString(),
            startStationId: sA, endStationId: sB
        });
        expect(r.status).toBe(401);

        // 403 (user normal)
        const userReg = await request(app).post('/auth/register').send({
            email: `client-${Date.now()}@example.com`, pseudo: 'client', password: 'secret123'
        });
        const userToken = userReg.body.token;
        r = await request(app).post('/trains')
            .set('Authorization', `Bearer ${userToken}`)
            .send({
                name: 'Hack2',
                time_of_departure: new Date().toISOString(),
                startStationId: sA, endStationId: sB
            });
        expect(r.status).toBe(403);
    });

    test('Create (201) + read details (200)', async () => {
        const dto = {
            name: 'TGV Jest',
            time_of_departure: '2030-12-31T09:00:00.000Z',
            startStationId: sA, endStationId: sB
        };
        const c = await request(app)
            .post('/trains')
            .set('Authorization', `Bearer ${adminToken}`)
            .send(dto);
        expect(c.status).toBe(201);
        trainId = c.body.id;

        const g = await request(app).get(`/trains/${trainId}`);
        expect(g.status).toBe(200);
        expect(g.body.id).toBe(trainId);
        expect(g.body.start_station.id).toBe(sA);
        expect(g.body.end_station.id).toBe(sB);
    });

    test('Validation: startStationId != endStationId + date ISO', async () => {
        const bad = await request(app)
            .post('/trains')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: 'Bad',
                time_of_departure: 'not-a-date',
                startStationId: sA, endStationId: sA
            });
        expect(bad.status).toBe(400);
    });

    test('Patch (200) + Delete (204)', async () => {
        const p = await request(app)
            .patch(`/trains/${trainId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'TGV Jest (mod)' });
        expect(p.status).toBe(200);
        expect(p.body.name).toMatch(/mod/);

        const d = await request(app)
            .delete(`/trains/${trainId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        expect(d.status).toBe(204);
    });

    test('Get 404 après suppression', async () => {
        const g = await request(app).get(`/trains/${trainId}`);
        expect(g.status).toBe(404);
    });
});
