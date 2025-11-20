import { Router, Application, Request, Response } from 'express';
import { AttendanceController } from '../controllers/attendanceController';
import { defaultSimulator } from '../services/zktecoNetworkSimulator';

const router = Router();
const attendanceController = new AttendanceController();

export function setRoutes(app: Application) {
    app.use('/attendance', router);
    router.get('/', attendanceController.getAttendance.bind(attendanceController));
    router.post('/', attendanceController.postAttendance.bind(attendanceController));
}

// Expose a lightweight device status route (connected machines)
export function setDeviceRoutes(app: Application) {
    app.get('/devices', (req: Request, res: Response) => {
        try {
            return res.json({ devices: defaultSimulator.getConnections() });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to get devices' });
        }
    });
}

// Add HTTP endpoints to inject events and manage the simulated device
export function setSimulateRoutes(app: Application) {
    app.post('/simulate/push', async (req: Request, res: Response) => {
        try {
            const { userId, timestamp, status } = req.body;
            if (!userId) return res.status(400).json({ error: 'userId is required' });
            await defaultSimulator.broadcastPushAttendance({ userId: Number(userId), timestamp: timestamp || new Date(), status: status || 'present' });
            return res.json({ success: true });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to broadcast push' });
        }
    });

    app.post('/simulate/enroll', async (req: Request, res: Response) => {
        try {
            const { userId, name } = req.body;
            if (!userId || !name) return res.status(400).json({ error: 'userId and name are required' });
            const u = await defaultSimulator.enrollUser(Number(userId), String(name));
            return res.json({ success: true, user: u });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to enroll user' });
        }
    });

    app.post('/simulate/time', async (req: Request, res: Response) => {
        try {
            const { timestamp } = req.body;
            if (!timestamp) return res.status(400).json({ error: 'timestamp is required' });
            const result = defaultSimulator.setDeviceTime(new Date(timestamp));
            return res.json({ success: true, result });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to set device time' });
        }
    });

    app.post('/simulate/disable', async (req: Request, res: Response) => {
        try {
            const { disabled } = req.body;
            if (typeof disabled === 'undefined') return res.status(400).json({ error: 'disabled is required' });
            const result = defaultSimulator.disableDevice(Boolean(disabled));
            return res.json({ success: true, result });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to set disable' });
        }
    });

    app.get('/simulate/state', async (req: Request, res: Response) => {
        try {
            const device = defaultSimulator.getDeviceInfo();
            return res.json({ device });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to get state' });
        }
    });

    // Server-Sent Events (SSE) endpoint for live updates
    app.get('/events', (req: Request, res: Response) => {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        const writeEvent = (type: string, payload: any) => {
            res.write(`event: ${type}\n`);
            res.write(`data: ${JSON.stringify(payload)}\n\n`);
        };
        const emitter = defaultSimulator.getEmitter();
        const connectHandler = (payload: any) => writeEvent('connect', payload);
        const disconnectHandler = (payload: any) => writeEvent('disconnect', payload);
        const pushHandler = (payload: any) => writeEvent('push', payload);
        emitter.on('connect', connectHandler);
        emitter.on('disconnect', disconnectHandler);
        emitter.on('push', pushHandler);
        // Keep the connection open
        req.on('close', () => {
            emitter.off('connect', connectHandler);
            emitter.off('disconnect', disconnectHandler);
            emitter.off('push', pushHandler);
        });
    });

    // Disconnect a TCP session
    app.post('/simulate/session/disconnect', async (req: Request, res: Response) => {
        try {
            const { id } = req.body;
            if (typeof id === 'undefined') return res.status(400).json({ error: 'id is required' });
            const ok = defaultSimulator.disconnectSession(Number(id));
            return res.json({ ok });
        } catch (err) {
            return res.status(500).json({ error: 'Failed' });
        }
    });

    // User management helpers
    app.post('/simulate/user/delete', async (req: Request, res: Response) => {
        try {
            const { userId } = req.body;
            if (!userId) return res.status(400).json({ error: 'userId is required' });
            const r = await defaultSimulator.deleteUser(Number(userId));
            return res.json({ success: true, result: r });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to delete user' });
        }
    });

    app.post('/simulate/user/set', async (req: Request, res: Response) => {
        try {
            const { userId, name } = req.body;
            if (!userId || !name) return res.status(400).json({ error: 'userId and name are required' });
            const r = await defaultSimulator.setUserInfo(Number(userId), String(name));
            return res.json({ success: true, result: r });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to set user' });
        }
    });

    app.get('/simulate/users', async (req: Request, res: Response) => {
        try {
            const users = await defaultSimulator.getUsers();
            return res.json({ users });
        } catch (err) {
            return res.status(500).json({ error: 'Failed to get users' });
        }
    });
}