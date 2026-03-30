const request = require('supertest');
const app = require('../src/app');

require("dotenv").config();

async function login(email, password) {
    const r = await request(app).post('/auth/login').send({ email, password });
    return r.body.token;
}

describe('Users & /me', () => {
    let adminToken, userToken, userId;

    beforeAll(async () => {
        adminToken = await login('admin2@example.com', process.env.PASSWORD_ADMIN);
        const reg = await request(app).post('/auth/register').send({
            email: `me-${Date.now()}@example.com`, pseudo: 'me', password: 'secret123'
        });
        userToken = reg.body.token;
        userId = reg.body.user?.id; // selon /auth/register actuel
    });

    test('Un user voit /me et peut PATCH son pseudo', async () => {
        const me1 = await request(app).get('/me').set('Authorization', `Bearer ${userToken}`);
        expect(me1.status).toBe(200);
        expect(me1.body.id).toBeTruthy();

        const p = await request(app).patch('/me')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ pseudo: 'me2' });
        expect(p.status).toBe(200);
        expect(p.body.pseudo).toBe('me2');
    });

    test('Un user ne peut pas PATCH un autre user (403)', async () => {
        const r = await request(app).patch(`/users/${userId}`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ pseudo: 'hack' });
        expect(r.status).toBe(403);
    });

    test('Un admin peut changer le rôle (200)', async () => {
        const r = await request(app).patch(`/users/${userId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: 'employee' });
        expect(r.status).toBe(200);
        expect(r.body.role).toBe('employee');
    });

    test('DELETE /me supprime le compte (204)', async () => {
        const d = await request(app).delete('/me').set('Authorization', `Bearer ${userToken}`);
        expect(d.status).toBe(204);
    });
});