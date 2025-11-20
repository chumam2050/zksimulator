import net from 'net';
import dgram from 'dgram';
import { EventEmitter } from 'events';
import { encodeMessage, decodeMessage, createAcknowledgment } from '../utils/zkProtocol';
import ZKTecoSimulator from './zktecoSimulator';
import ZKProtocolHandler from './zkProtocolHandler';
import { encodePacket, decodePacket, decodePayloadAsJSON, ZKBuiltinCmds } from './zkBinaryProtocol';

export interface ConnectionInfo {
    id: number;
    remoteAddress: string;
    remotePort: number;
    connectedAt: Date;
}

export class ZKTecoNetworkSimulator {
    private server: net.Server | null = null;
    private nextId = 1;
    private connections: Map<number, net.Socket> = new Map();
    private udpServer: dgram.Socket | null = null;
    private protocolHandler: ZKProtocolHandler;
    private deviceService: ZKTecoSimulator;
    private emitter: EventEmitter;

    constructor(private port = 4370) {
        this.deviceService = new ZKTecoSimulator();
        this.protocolHandler = new ZKProtocolHandler(this.deviceService);
        this.emitter = new EventEmitter();
    }

    public start(): Promise<void> {
        return new Promise((resolve, reject) => {
            if (this.server) return resolve();

            this.server = net.createServer((socket) => {
                const id = this.nextId++;
                const remoteAddress = socket.remoteAddress || 'unknown';
                const remotePort = socket.remotePort || 0;
                this.connections.set(id, socket);
                console.log(`Client connected: id=${id} ${remoteAddress}:${remotePort}`);
                this.emitter.emit('connect', { id, remoteAddress, remotePort });

                // accumulate buffer to handle fragmented packets
                let buffer = Buffer.alloc(0);
                socket.on('data', async (data: Buffer) => {
                    try {
                        buffer = Buffer.concat([buffer, data]);
                        while (buffer.length >= 14) { // minimal packet size
                            const packet = decodePacket(buffer);
                            if (!packet) break; // wait for more
                            const expectedLen = 2 + 2 + 4 + 4 + (packet.payload.length) + 2;
                            const dataBuf = buffer.slice(0, expectedLen);
                            buffer = buffer.slice(expectedLen);
                                        // handle packet
                                        const response = await this.protocolHandler.handle(packet.cmd, packet.payload, packet.sessionId);
                                        if (response) {
                                            socket.write(response);
                                        }
                        }
                    } catch (err) {
                        console.error('Error handling protocol', err);
                    }
                });

                socket.on('error', (e) => {
                    console.warn(`Socket error [${id}]`, e.message);
                });

                socket.on('close', () => {
                    this.connections.delete(id);
                    console.log(`Client disconnected: id=${id}`);
                    this.emitter.emit('disconnect', { id, remoteAddress, remotePort });
                });
            });

            this.server.on('error', (err) => {
                return reject(err);
            });

            this.server.listen(this.port, () => {
                console.log(`ZKTeco simulator network server listening on port ${this.port}`);
                resolve();
            });
        });
    }

    public stop(): void {
        this.server?.close();
        this.server = null;
        this.connections.forEach((s) => s.destroy());
        this.connections.clear();
        if (this.udpServer) {
            this.udpServer.close();
            this.udpServer = null;
        }
    }

    public getConnections(): ConnectionInfo[] {
        const info: ConnectionInfo[] = [];
        let idx = 1;
        for (const [id, socket] of this.connections) {
            info.push({
                id,
                remoteAddress: socket.remoteAddress || 'unknown',
                remotePort: socket.remotePort || 0,
                connectedAt: new Date(),
            });
            idx++;
        }
        return info;
    }

    public getUsers() {
        return this.deviceService.getUsers();
    }

    public getAttendance() {
        return this.deviceService.getAttendance();
    }

    public addAttendanceRecord(att: { userId: number; timestamp: Date; status: string }) {
        return this.deviceService.addAttendanceRecord(att);
    }

    public startUdpDiscovery(): void {
        if (this.udpServer) return;
        this.udpServer = dgram.createSocket('udp4');
        this.udpServer.on('message', (msg, rinfo) => {
            console.log(`UDP discovery message from ${rinfo.address}:${rinfo.port}: ${msg}`);
            // A naive reply: send an encoded message containing device id
            const reply = encodeMessage(JSON.stringify({ device: this.deviceService.getDeviceInfo() }));
            this.udpServer?.send(reply, rinfo.port, rinfo.address);
        });
        this.udpServer.bind(this.port, () => {
            console.log(`UDP discovery listening on port ${this.port}`);
        });
    }

    public async broadcastPushAttendance(att: { userId: number; timestamp: string | Date; status?: string }) {
        // convert timestamp to Date
        const timestamp = typeof att.timestamp === 'string' ? new Date(att.timestamp) : att.timestamp || new Date();
        const record = { userId: att.userId, timestamp, status: att.status || 'present' };
        // Save to device service
        await this.deviceService.addAttendanceRecord({ userId: record.userId, timestamp: record.timestamp, status: record.status });

        const payload = Buffer.from(JSON.stringify({ id: Date.now(), userId: record.userId, timestamp: record.timestamp.toISOString(), status: record.status }));
        const pkt = encodePacket(ZKBuiltinCmds.PushAttendance, 0, payload);
        // send to all connected sockets
        for (const [id, socket] of this.connections) {
            try {
                socket.write(pkt);
            } catch (e: any) {
                console.warn('Failed to send push to', id, e?.message);
            }
        }
        // emit for SSE/UI
        this.emitter.emit('push', { id: Date.now(), userId: record.userId, timestamp: record.timestamp.toISOString(), status: record.status });
    }

    public getEmitter(): EventEmitter { return this.emitter; }

    public disconnectSession(id: number) {
        const socket = this.connections.get(id);
        if (socket) {
            socket.destroy();
            this.connections.delete(id);
            return true;
        }
        return false;
    }

    public enrollUser(userId: number, name: string) {
        return this.deviceService.enrollUser(userId, name);
    }

    public setDeviceTime(dt: Date) {
        return this.deviceService.setDeviceTime(dt);
    }

    public disableDevice(disabled: boolean) {
        return this.deviceService.disableDevice(disabled);
    }

    public deleteUser(userId: number) {
        return this.deviceService.deleteUser(userId);
    }

    public setUserInfo(userId: number, name: string) {
        return this.deviceService.setUserInfo(userId, name);
    }

    public getDeviceInfo() {
        return this.deviceService.getDeviceInfo();
    }
}

export const defaultSimulator = new ZKTecoNetworkSimulator();
