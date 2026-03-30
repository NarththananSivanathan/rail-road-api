const request = require('supertest');
const app = require('../src/app');

require("dotenv").config();

async function login(email, password) {
    const r = await request(app).post('/auth/login').send({ email, password });
    return r.body.token;
}

describe('Bookings', () => {
    let adminToken, empToken, userToken;
    let stationA, stationB, trainId, bookingCode;

    beforeAll(async () => {
        adminToken = await login('admin2@example.com', process.env.PASSWORD_ADMIN);

        // créer un employé (ou convertir user@example.com en employee côté SQL si déjà présent)
        const empLogin = await request(app).post('/auth/login').send({
            email: 'employee@example.com', password: process.env.PASSWORD_EMPLOYEE
        });
        empToken = empLogin.body.token;

        // créer un client
        const reg = await request(app).post('/auth/register').send({
            email: `client-${Date.now()}@example.com`, pseudo: 'cli', password: 'secret123'
        });
        userToken = reg.body.token;

        // 2 gares
        const s1 = await request(app).post('/stations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: `B-STA-${Date.now()}`, open_hour: '06:00', close_hour: '21:00' });
        const s2 = await request(app).post('/stations')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: `B-STB-${Date.now()}`, open_hour: '07:00', close_hour: '22:00' });
        stationA = s1.body.id; stationB = s2.body.id;

        // Train
        const t = await request(app).post('/trains')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: 'Train Book',
                time_of_departure: '2031-01-01T08:00:00.000Z',
                startStationId: stationA, endStationId: stationB
            });
        trainId = t.body.id;
    });

    test('Créer une réservation (201) + /bookings/me', async () => {
        const b = await request(app).post('/bookings')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ trainId });
        expect(b.status).toBe(201);
        expect(b.body.status).toBe('valid');
        bookingCode = b.body.code;

        const me = await request(app).get('/bookings/me')
            .set('Authorization', `Bearer ${userToken}`);
        expect(me.status).toBe(200);
        expect(Array.isArray(me.body)).toBe(true);
        expect(me.body.find(x => x.code === bookingCode)).toBeTruthy();
    });

    test('Un employé peut lire et valider (200), puis 400 si re-valide', async () => {
        const get = await request(app).get(`/bookings/${bookingCode}`)
            .set('Authorization', `Bearer ${empToken}`);
        expect(get.status).toBe(200);
        expect(get.body.status).toBe('valid');

        const val = await request(app).post(`/bookings/${bookingCode}/validate`)
            .set('Authorization', `Bearer ${empToken}`);
        expect(val.status).toBe(200);
        expect(val.body.status).toBe('used');

        const again = await request(app).post(`/bookings/${bookingCode}/validate`)
            .set('Authorization', `Bearer ${empToken}`);
        expect(again.status).toBe(400);
    });

    test('Un user normal ne peut pas accéder à /bookings/{code}', async () => {
        const r = await request(app).get(`/bookings/${bookingCode}`)
            .set('Authorization', `Bearer ${userToken}`);
        expect([401,403]).toContain(r.status);
    });
});