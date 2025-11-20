import net from 'net';
import { defaultSimulator } from '../src/services/zktecoNetworkSimulator';
import { initDB } from '../src/services/db';
import { decodePacket, ZKBuiltinCmds } from '../src/services/zkBinaryProtocol';

describe('Network Simulator', () => {
    beforeAll(async () => {
        await initDB();
        await defaultSimulator.start();
        defaultSimulator.startUdpDiscovery();
    });

    afterAll(() => {
        defaultSimulator.stop();
    });

    test('should broadcast push to connected clients', (done) => {
        const client = new net.Socket();
        client.connect(4370, '127.0.0.1', () => {
            // Wait a bit and then broadcast
            setTimeout(() => {
                defaultSimulator.broadcastPushAttendance({ userId: 123, timestamp: new Date().toISOString(), status: 'present' });
            }, 50);
        });

        client.on('data', (data) => {
            const pkt = decodePacket(data);
            if (!pkt) return;
            expect(pkt.cmd).toBe(ZKBuiltinCmds.PushAttendance);
            client.destroy();
            done();
        });

        client.on('error', (err) => {
            done(err);
        });
    }, 5000);
});
