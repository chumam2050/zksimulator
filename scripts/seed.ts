import { initDB, addUser, addAttendance } from '../src/services/db';

async function seed() {
    try {
        await initDB();
        await addUser(1, 'Alice');
        await addUser(2, 'Bob');
        await addUser(3, 'Carol');
        await addAttendance(1, new Date('2025-01-01T08:00:00Z'), 'present');
        await addAttendance(2, new Date('2025-01-02T09:00:00Z'), 'present');
        console.log('Seeded DB with sample data');
    } catch (err) {
        console.error('Seeding failed', err);
    }
}

seed();
