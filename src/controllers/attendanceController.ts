import { Request, Response } from 'express';
import { defaultSimulator } from '../services/zktecoNetworkSimulator';
import { Attendance } from '../models/attendance';

export class AttendanceController {
    constructor() {}
    public getAttendance = async (req: Request, res: Response): Promise<void> => {
        const attendanceRecords = await defaultSimulator.getAttendance();
        res.json(attendanceRecords);
    };

    public postAttendance = async (req: Request, res: Response): Promise<void> => {
        const { userId, timestamp, status } = req.body;
        const attendance = { userId: Number(userId), timestamp: new Date(timestamp || Date.now()), status };
        await defaultSimulator.addAttendanceRecord(attendance);
        res.status(201).json({ message: 'Attendance record added successfully', attendance });
    };
}