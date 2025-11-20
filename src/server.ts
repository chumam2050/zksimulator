import app from './app';
import { defaultSimulator } from './services/zktecoNetworkSimulator';
import { initDB } from './services/db';

const PORT = process.env.PORT || 3000;

(async () => {
    try {
        await initDB();
        let server: any = null;
        server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            if (process.env.ENABLE_ZK_SIM !== 'false') {
                defaultSimulator.start().catch((e) => console.error('Failed to start ZK TCP server', e));
                defaultSimulator.startUdpDiscovery();
            }
        });

        const shutdown = () => {
            console.log('Stopping server...');
            defaultSimulator.stop();
            server.close(() => process.exit(0));
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
    } catch (err) {
        console.error('Failed to initialize DB or start server', err);
        process.exit(1);
    }
})();