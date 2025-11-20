import net from 'net';
import { encodePacket, ZKBuiltinCmds, decodePacket } from '../services/zkBinaryProtocol';

// Quick example client that connects to a server and requests device info/users/logs
const HOST = process.env.HOST || '127.0.0.1';
const PORT = parseInt(process.env.PORT || '4370', 10);

const client = new net.Socket();

client.connect(PORT, HOST, () => {
    console.log('Connected to server');
    // send connect packet
    const sessionId = 1;
    const pack = encodePacket(ZKBuiltinCmds.Connect, sessionId, Buffer.from('HELLO'));
    client.write(pack);
    setTimeout(() => {
        client.write(encodePacket(ZKBuiltinCmds.GetDeviceInfo, sessionId));
    }, 200);
    setTimeout(() => {
        client.write(encodePacket(ZKBuiltinCmds.GetUsers, sessionId));
    }, 400);
    setTimeout(() => {
        client.write(encodePacket(ZKBuiltinCmds.GetAttendance, sessionId));
    }, 600);
});

let buffer = Buffer.alloc(0);
client.on('data', (data) => {
    buffer = Buffer.concat([buffer, data]);
    const packet = decodePacket(buffer);
    if (packet) {
        const payload = packet.payload.toString('utf-8');
        console.log('Received response', packet.cmd, 'session', packet.sessionId, payload);
        buffer = Buffer.alloc(0);
    }
});

client.on('close', () => {
    console.log('Connection closed');
});
