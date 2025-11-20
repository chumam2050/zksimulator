import * as db from './db';

export class ZKTecoSimulator {
    private enabled: boolean;
    private deviceTime: Date;
    constructor() {
        this.enabled = true;
        this.deviceTime = new Date();
    }

    async addAttendanceRecord(att: { userId: number; timestamp: Date; status: string }) {
        return db.addAttendance(att.userId, att.timestamp, att.status);
    }

    async getAttendance() {
        return db.getAttendance();
    }

    async getUsers() {
        return db.getUsers();
    }

    getDeviceInfo() {
        return { deviceId: 'sim-1', deviceName: 'ZK Simulator', enabled: this.enabled, deviceTime: this.deviceTime.toISOString() };
    }

    async enrollUser(userId: number, name: string) {
        await db.addUser(userId, name);
        return { userId, name };
    }

    setDeviceTime(dt: Date) {
        this.deviceTime = dt;
        return { deviceTime: this.deviceTime.toISOString() };
    }

    async deleteUser(userId: number) {
        await db.deleteUser(userId);
        return { userId };
    }

    async setUserInfo(userId: number, name: string) {
        await db.updateUser(userId, name);
        return { userId, name };
    }

    disableDevice(disabled: boolean) {
        this.enabled = !disabled ? true : false;
        return { enabled: this.enabled };
    }
}

export default ZKTecoSimulator;