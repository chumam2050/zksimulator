import React, { useEffect, useState } from 'react';

function useSSE(url: string) {
  const [events, setEvents] = useState<any[]>([]);
  useEffect(() => {
    const es = new EventSource(url);
    es.addEventListener('connect', (e: any) => setEvents((s) => [...s, { type: 'connect', data: JSON.parse(e.data) }]));
    es.addEventListener('disconnect', (e: any) => setEvents((s) => [...s, { type: 'disconnect', data: JSON.parse(e.data) }]));
    es.addEventListener('push', (e: any) => setEvents((s) => [...s, { type: 'push', data: JSON.parse(e.data) }]));
    return () => es.close();
  }, [url]);
  return events;
}

export default function App() {
  const [users, setUsers] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const events = useSSE('/events');

  async function refresh() {
    const u = await fetch('/simulate/users').then(r => r.json());
    setUsers(u.users || []);
    const d = await fetch('/devices').then(r => r.json());
    setDevices(d.devices || []);
    const a = await fetch('/attendance').then(r => r.json());
    setAttendance(a || []);
  }

  useEffect(() => { refresh(); }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>ZK Simulator (React UI)</h1>
      <button onClick={refresh}>Refresh</button>
      <div style={{ display: 'flex', gap: 20 }}>
        <div style={{ flex: 1 }}>
          <h2>Sessions</h2>
          <ul>
            {devices.map((s: any) => (
              <li key={s.id}>id:{s.id} {s.remoteAddress}:{s.remotePort} <button onClick={async () => { await fetch('/simulate/session/disconnect', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ id: s.id })}); refresh(); }}>Disconnect</button></li>
            ))}
          </ul>
        </div>
        <div style={{ flex: 1 }}>
          <h2>Users</h2>
          <ul>
            {users.map((u:any) => <li key={u.userId}>{u.userId} - {u.name}</li>)}
          </ul>
        </div>
        <div style={{ flex: 2 }}>
          <h2>Live Events</h2>
          <div style={{ maxHeight: 300, overflow: 'auto', background: '#f6f8fa', padding: 8 }}>
            {events.map((e, idx) => <div key={idx}><b>{e.type}</b>: {JSON.stringify(e.data)}</div>)}
          </div>
        </div>
      </div>
      <h2>Attendance</h2>
      <ul>{attendance.map(a => <li key={a.id}>{a.id} - {a.userId} - {a.timestamp} - {a.status}</li>)}</ul>
    </div>
  );
}
