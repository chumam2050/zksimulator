export interface AttendanceRecord {
    id: number;
    userId: number;
    timestamp: Date;
    status: 'present' | 'absent' | 'late';
}

export interface DeviceInfo {
    deviceId: string;
    deviceName: string;
    location: string;
}