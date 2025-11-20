import request from 'supertest';
import app from '../src/app';
import { defaultSimulator } from '../src/services/zktecoNetworkSimulator';
import { initDB } from '../src/services/db';

describe('Simulate endpoints', () => {
    beforeAll(async () => {
        await initDB();
        await defaultSimulator.start();
        defaultSimulator.startUdpDiscovery();
    });

    afterAll(() => {
        defaultSimulator.stop();
    });

    test('enroll endpoint', async () => {
        const r = await request(app).post('/simulate/enroll').send({ userId: 999, name: 'Tester' });
        expect(r.status).toBe(200);
        expect(r.body).toHaveProperty('user');
        expect(r.body.user).toMatchObject({ userId: 999, name: 'Tester' });
    });

    test('time endpoint', async () => {
        const t = new Date('2025-12-12T12:00:00Z').toISOString();
        const r = await request(app).post('/simulate/time').send({ timestamp: t });
        expect(r.status).toBe(200);
        expect(r.body.result).toHaveProperty('deviceTime', t);
    });

    test('disable endpoint', async () => {
        const r = await request(app).post('/simulate/disable').send({ disabled: true });
        expect(r.status).toBe(200);
        expect(r.body.result).toHaveProperty('enabled', false);
    });

    test('push endpoint', async () => {
        const r = await request(app).post('/simulate/push').send({ userId: 1000, status: 'present' });
        expect(r.status).toBe(200);
        expect(r.body).toHaveProperty('success', true);
    });

    test('delete user', async () => {
        // ensure user exists, then delete
        await request(app).post('/simulate/enroll').send({ userId: 2000, name: 'DeleteMe' });
        const r = await request(app).post('/simulate/user/delete').send({ userId: 2000 });
        expect(r.status).toBe(200);
        expect(r.body.result).toMatchObject({ userId: 2000 });
    });

    test('set user info', async () => {
        await request(app).post('/simulate/enroll').send({ userId: 3000, name: 'OldName' });
        const r = await request(app).post('/simulate/user/set').send({ userId: 3000, name: 'NewName' });
        expect(r.status).toBe(200);
        expect(r.body.result).toMatchObject({ userId: 3000, name: 'NewName' });
    });
});
