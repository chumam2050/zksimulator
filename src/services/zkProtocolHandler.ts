import { encodeMessage } from '../utils/zkProtocol';
import ZKTecoSimulator from './zktecoSimulator';
import { ZKBuiltinCmds, decodePayloadAsJSON, encodePacket } from './zkBinaryProtocol';

// Define a simple binary protocol so external clients can request data by opcode.
// This is a simplified design for compatibility testing; opcodes and payloads are not the real
// zkemkeeper binary protocol but serve to demonstrate handling.
export class ZKProtocolHandler {
    constructor(private device: ZKTecoSimulator) {}
    public async handle(opcode: number, payload: Buffer, sessionId = 0): Promise<Buffer> {
        switch (opcode) {
            case ZKBuiltinCmds.GetUsers:
                return await this.handleGetUsers(sessionId);
            case ZKBuiltinCmds.GetAttendance:
                return await this.handleGetAttendance(sessionId);
            case ZKBuiltinCmds.GetDeviceInfo:
                return await this.handleGetDeviceInfo(sessionId);
            case ZKBuiltinCmds.KeepAlive:
                return await this.handleKeepAlive(sessionId);
            case ZKBuiltinCmds.Connect:
                return await this.handleConnect(sessionId);
            case ZKBuiltinCmds.PushAttendance:
                return await this.handlePushAttendance(sessionId, payload);
            case ZKBuiltinCmds.EnrollUser:
                return await this.handleEnrollUser(sessionId, payload);
            case ZKBuiltinCmds.SetDeviceTime:
                return await this.handleSetDeviceTime(sessionId, payload);
            case ZKBuiltinCmds.DisableDevice:
                return await this.handleDisableDevice(sessionId, payload);
            case ZKBuiltinCmds.DeleteUser:
                return await this.handleDeleteUser(sessionId, payload);
            case ZKBuiltinCmds.SetUserInfo:
                return await this.handleSetUserInfo(sessionId, payload);
            default:
                return encodePacket(0xffff, sessionId, Buffer.from(`ERR:UnknownOpcode:${opcode}`));
        }
    }

    private async handleGetUsers(sessionId: number): Promise<Buffer> {
        const users = await this.device.getUsers();
        return encodePacket(ZKBuiltinCmds.GetUsers, sessionId, Buffer.from(JSON.stringify({ users })));
    }

    private async handleGetAttendance(sessionId: number): Promise<Buffer> {
        const logs = await this.device.getAttendance();
        return encodePacket(ZKBuiltinCmds.GetAttendance, sessionId, Buffer.from(JSON.stringify({ logs })));
    }

    private async handleGetDeviceInfo(sessionId: number): Promise<Buffer> {
        return encodePacket(ZKBuiltinCmds.GetDeviceInfo, sessionId, Buffer.from(JSON.stringify({ device: this.device.getDeviceInfo() })));
    }

    private async handleKeepAlive(sessionId: number): Promise<Buffer> {
        return encodePacket(ZKBuiltinCmds.KeepAlive, sessionId, Buffer.from('ACK:KEEPALIVE'));
    }

    private async handleConnect(sessionId: number): Promise<Buffer> {
        // Acknowledge connect; new session id could be assigned by server in a real device
        return encodePacket(ZKBuiltinCmds.Connect, sessionId, Buffer.from('OK:WELCOME'));
    }

    private async handlePushAttendance(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || typeof data.userId !== 'number') {
            return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        }
        const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();
        await this.device.addAttendanceRecord({ userId: data.userId, timestamp, status: data.status || 'present' });
        return encodePacket(ZKBuiltinCmds.PushAttendance, sessionId, Buffer.from('OK:PUSHED'));
    }

    private async handleEnrollUser(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || typeof data.userId !== 'number' || typeof data.name !== 'string') {
            return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        }
        await this.device.enrollUser(data.userId, data.name);
        return encodePacket(ZKBuiltinCmds.EnrollUser, sessionId, Buffer.from('OK:ENROLLED'));
    }

    private async handleSetDeviceTime(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || !data.timestamp) {
            return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        }
        const dt = new Date(data.timestamp);
        this.device.setDeviceTime(dt);
        return encodePacket(ZKBuiltinCmds.SetDeviceTime, sessionId, Buffer.from('OK:SET_TIME'));
    }

    private async handleDisableDevice(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || typeof data.disabled !== 'boolean') {
            return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        }
        this.device.disableDevice(Boolean(data.disabled));
        return encodePacket(ZKBuiltinCmds.DisableDevice, sessionId, Buffer.from('OK:DISABLED'));
    }

    private async handleDeleteUser(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || typeof data.userId !== 'number') return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        await this.device.deleteUser(data.userId);
        return encodePacket(ZKBuiltinCmds.DeleteUser, sessionId, Buffer.from('OK:DELETED'));
    }

    private async handleSetUserInfo(sessionId: number, payload: Buffer): Promise<Buffer> {
        const data = decodePayloadAsJSON(payload);
        if (!data || typeof data.userId !== 'number' || typeof data.name !== 'string') return encodePacket(0xffff, sessionId, Buffer.from('ERR:INVALID_PAYLOAD'));
        await this.device.setUserInfo(data.userId, data.name);
        return encodePacket(ZKBuiltinCmds.SetUserInfo, sessionId, Buffer.from('OK:UPDATED'));
    }
}

export default ZKProtocolHandler;
