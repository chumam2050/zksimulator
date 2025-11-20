#!/usr/bin/env node
import http from 'http';
import querystring from 'querystring';

const host = process.env.HOST || 'localhost';
const port = process.env.PORT || 3000;

function post(path: string, data: any) {
    const payload = JSON.stringify(data);
    const options = {
        hostname: host,
        port: port,
        path: path,
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
        },
    };
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => (body += chunk));
            res.on('end', () => resolve({ status: res.statusCode, body }));
        });
        req.on('error', (err) => reject(err));
        req.write(payload);
        req.end();
    });
}

async function main() {
    const args = process.argv.slice(2);
    const action = args[0];
    if (!action) {
        console.error('Usage: cli.ts <action> [options]');
        console.error('Actions: push, enroll, time, disable, delete-user, set-user');
        process.exit(1);
    }
    const params = {} as any;
    for (let i = 1; i < args.length; i++) {
        const [k, v] = args[i].split('=');
        params[k.replace(/^--/, '')] = v || true;
    }
    try {
        switch (action) {
            case 'push': {
                if (!params.userId) throw new Error('userId required');
                const data = { userId: Number(params.userId), timestamp: params.timestamp || new Date().toISOString(), status: params.status || 'present' };
                const r: any = await post('/simulate/push', data);
                console.log('PUSH RESULT', r);
                break;
            }
            case 'enroll': {
                if (!params.userId || !params.name) throw new Error('userId and name required');
                const data = { userId: Number(params.userId), name: String(params.name) };
                const r: any = await post('/simulate/enroll', data);
                console.log('ENROLL RESULT', r);
                break;
            }
            case 'time': {
                if (!params.timestamp) throw new Error('timestamp required');
                const data = { timestamp: params.timestamp };
                const r: any = await post('/simulate/time', data);
                console.log('TIME RESULT', r);
                break;
            }
            case 'disable': {
                if (typeof params.disabled === 'undefined') throw new Error('--disabled=true|false required');
                const data = { disabled: params.disabled === 'true' || params.disabled === true };
                const r: any = await post('/simulate/disable', data);
                console.log('DISABLE RESULT', r);
                break;
            }
            case 'delete-user': {
                if (!params.userId) throw new Error('userId required');
                const data = { userId: Number(params.userId) };
                const r: any = await post('/simulate/user/delete', data);
                console.log('DELETE USER RESULT', r);
                break;
            }
            case 'set-user': {
                if (!params.userId || !params.name) throw new Error('userId and name required');
                const data = { userId: Number(params.userId), name: String(params.name) };
                const r: any = await post('/simulate/user/set', data);
                console.log('SET USER RESULT', r);
                break;
            }
            default:
                console.error('unknown action', action);
        }
    } catch (err) {
        console.error('Error', err);
    }
}

main();
