// A simplified, documented binary packet format intended to emulate ZKTeco device protocol
// for compatibility with zkemkeeper.dll client testing.
//
// Packet layout (Little Endian):
//  - 2 bytes: Signature (0x5A, 0x4B) => 'ZK'
//  - 2 bytes: Command (uint16)
//  - 4 bytes: Session ID (uint32)
//  - 4 bytes: Payload length (uint32)
//  - N bytes: Payload
//  - 2 bytes: CRC16 of header+payload (uint16)
//
// This is inspired by ZK device packet framing; exact formats vary by device. This file
// implements parsing & encoding utilities and a CRC16-CCITT function.

export enum ZKBuiltinCmds {
    Connect = 0x01,
    Disconnect = 0x02,
    KeepAlive = 0x03,
    GetDeviceInfo = 0x10,
    SetDeviceTime = 0x11,
    DisableDevice = 0x12,
    EnrollUser = 0x13,
    DeleteUser = 0x14,
    SetUserInfo = 0x15,
    GetUsers = 0x20,
    GetAttendance = 0x21,
    PushAttendance = 0x22,
}

import { Buffer } from 'buffer';

export interface ZKPacket {
    cmd: number;
    sessionId: number;
    payload: Buffer;
}

const SIGNATURE = Buffer.from([0x5a, 0x4b]); // 'ZK'

export function encodePacket(cmd: number, sessionId: number, payload: Buffer | string = Buffer.alloc(0)): Buffer {
    const payloadBuf = typeof payload === 'string' ? Buffer.from(payload, 'utf-8') : payload;
    const header = Buffer.alloc(2 + 2 + 4 + 4); // sig(2) + cmd(2) + sessionId(4) + payloadLen(4)
    SIGNATURE.copy(header, 0);
    header.writeUInt16LE(cmd, 2);
    header.writeUInt32LE(sessionId >>> 0, 4);
    header.writeUInt32LE(payloadBuf.length >>> 0, 8);
    const withoutCrc = Buffer.concat([header, payloadBuf]);
    const crc = crc16CCITT(withoutCrc);
    const crcBuf = Buffer.alloc(2);
    crcBuf.writeUInt16LE(crc, 0);
    return Buffer.concat([withoutCrc, crcBuf]);
}

export function decodePacket(buffer: Buffer): ZKPacket | null {
    if (buffer.length < 2 + 2 + 4 + 4 + 2) return null;
    if (buffer[0] !== SIGNATURE[0] || buffer[1] !== SIGNATURE[1]) return null;
    const cmd = buffer.readUInt16LE(2);
    const sessionId = buffer.readUInt32LE(4);
    const payloadLen = buffer.readUInt32LE(8);
    const expectedLen = 2 + 2 + 4 + 4 + payloadLen + 2;
    if (buffer.length < expectedLen) return null; // incomplete
    const payload = buffer.slice(12, 12 + payloadLen);
    const crcFromPacket = buffer.readUInt16LE(12 + payloadLen);
    const crcCalc = crc16CCITT(buffer.slice(0, 12 + payloadLen));
    if (crcFromPacket !== crcCalc) return null;
    return { cmd, sessionId, payload };
}

// CRC16-CCITT implementation (polynomial 0x1021, initial 0xFFFF)
export function crc16CCITT(buf: Buffer, initial = 0xffff): number {
    let crc = initial & 0xffff;
    for (let i = 0; i < buf.length; i++) {
        crc ^= (buf[i] & 0xff) << 8;
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) crc = ((crc << 1) ^ 0x1021) & 0xffff;
            else crc = (crc << 1) & 0xffff;
        }
    }
    return crc & 0xffff;
}

// Helper to read payload as UTF-8 JSON (if payload is JSON string), otherwise raw buffer
export function decodePayloadAsJSON(payload: Buffer): any {
    try {
        const decoded = payload.toString('utf-8');
        return JSON.parse(decoded);
    } catch (e) {
        return null;
    }
}

export default {
    encodePacket,
    decodePacket,
    crc16CCITT,
    decodePayloadAsJSON,
};
