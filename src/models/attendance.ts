export class Attendance {
    id: number;
    userId: number;
    timestamp: Date;
    status: string;

    constructor(id: number, userId: number, timestamp: Date, status: string) {
        this.id = id;
        this.userId = userId;
        this.timestamp = timestamp;
        this.status = status;
    }
}