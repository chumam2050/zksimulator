import request from 'supertest';
import app from '../src/app';
import { defaultSimulator } from '../src/services/zktecoNetworkSimulator';
import { initDB } from '../src/services/db';
import { Attendance } from '../src/models/attendance';

describe('Attendance API', () => {
    beforeAll(async () => {
        await initDB();
    });

    afterEach(() => {
        // no-op
    });

    it('should post attendance record', async () => {
        const attendanceData = {
            userId: 123,
            timestamp: new Date().toISOString(),
            status: 'present'
        };

        const response = await request(app)
            .post('/attendance')
            .send(attendanceData)
            .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.userId).toBe(attendanceData.userId);
        expect(response.body.status).toBe(attendanceData.status);
    });

    it('should get attendance records', async () => {
        const attendanceData = { userId: 123, timestamp: new Date().toISOString(), status: 'present' };
        defaultSimulator.addAttendanceRecord({ userId: 123, timestamp: new Date(attendanceData.timestamp), status: attendanceData.status });

        const response = await request(app)
            .get('/attendance')
            .expect(200);

        expect(response.body).toBeInstanceOf(Array);
        expect(response.body.length).toBeGreaterThan(0);
        expect(response.body[0]).toHaveProperty('userId', attendanceData.userId);
    });
});