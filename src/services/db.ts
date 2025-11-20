import mysql from 'mysql2/promise';

let pool: any = null;

export async function initDB(config?: { host?: string; port?: number; user?: string; password?: string; database?: string }) {
    if (pool) return pool;
    const host = config?.host || process.env.DB_HOST || '127.0.0.1';
    const port = config?.port || Number(process.env.DB_PORT || 3306);
    const user = config?.user || process.env.DB_USER || 'root';
    const password = config?.password || process.env.DB_PASSWORD || '';
    const database = config?.database || process.env.DB_NAME || 'zk_simulator';
    pool = mysql.createPool({ host, port, user, password, database, waitForConnections: true, connectionLimit: 10 });

    // Initialize tables if not exists
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL UNIQUE,
            name VARCHAR(255)
        );
    `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS attendance (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            timestamp DATETIME NOT NULL,
            status VARCHAR(64)
        );
    `);
    return pool;
}

export function getPool(): any {
    return pool;
}

export async function getUsers(): Promise<{ userId: number; name: string }[]> {
    if (!pool) throw new Error('DB not initialized');
    const [rows] = await pool.query('SELECT user_id as userId, name FROM users ORDER BY user_id');
    // rows is any[], cast
    return (rows as any[]).map(r => ({ userId: r.userId, name: r.name }));
}

export async function addUser(userId: number, name: string) {
    if (!pool) throw new Error('DB not initialized');
    await pool.query('INSERT IGNORE INTO users (user_id, name) VALUES (?, ?) ', [userId, name]);
    return { userId, name };
}

export async function deleteUser(userId: number) {
    if (!pool) throw new Error('DB not initialized');
    await pool.query('DELETE FROM users WHERE user_id = ?', [userId]);
    return { userId };
}

export async function updateUser(userId: number, name: string) {
    if (!pool) throw new Error('DB not initialized');
    await pool.query('UPDATE users SET name = ? WHERE user_id = ?', [name, userId]);
    return { userId, name };
}

export async function getAttendance(): Promise<{ id: number; userId: number; timestamp: string; status: string }[]> {
    if (!pool) throw new Error('DB not initialized');
    const [rows] = await pool.query('SELECT id, user_id as userId, timestamp, status FROM attendance ORDER BY id');
    return (rows as any[]).map(r => ({ id: r.id, userId: r.userId, timestamp: r.timestamp, status: r.status }));
}

export async function addAttendance(userId: number, timestamp: Date, status: string) {
    if (!pool) throw new Error('DB not initialized');
    const [res] = await pool.query('INSERT INTO attendance (user_id, timestamp, status) VALUES (?, ?, ?)', [userId, timestamp, status]);
    const insertId = (res as any).insertId;
    return { id: insertId, userId, timestamp: timestamp.toISOString(), status };
}

export default { initDB, getPool, getUsers, addUser, deleteUser, updateUser, getAttendance, addAttendance };
