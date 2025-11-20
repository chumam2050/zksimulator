import { initDB } from '../src/services/db';

async function run() {
    try {
        await initDB();
        console.log('DB initialized/migrations applied');
    } catch (err) {
        console.error('Migration failed', err);
    }
}

run();
