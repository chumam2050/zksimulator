- EnrollUser (0x13) payload:
- PushAttendance (0x22) payload (client -> device or server->client):
# ZK Attendance Simulator

## Overview
The ZK Attendance Simulator is a simple server application that simulates the functionality of ZKTeco attendance machines. It allows users to manage attendance records, simulating the behavior of a real attendance device.

## Features
- Simulates adding and retrieving attendance records.
- Provides a RESTful API for attendance management.
- Supports basic device management.

## Project Structure
```
zksimulator
├── src
│   ├── app.ts                     # Main entry point of the application
│   ├── server.ts                  # Server logic to start and listen
│   ├── controllers
│   │   └── attendanceController.ts # Handles attendance-related requests
│   ├── routes
│   │   └── index.ts               # Defines application routes
│   ├── services
│   │   └── zktecoSimulator.ts      # Simulates ZKTeco attendance machine
│   ├── models
│   │   ├── attendance.ts           # Structure of attendance records
│   │   └── device.ts               # Represents the ZKTeco device
│   ├── utils
│   │   └── zkProtocol.ts           # Utility functions for ZKTeco protocols
│   └── types
│       └── index.ts                # TypeScript interfaces for the application
├── config
│   └── default.json                # Configuration settings
├── tests
│   └── attendance.spec.ts          # Unit tests for attendance functionalities
├── .env.example                    # Example of environment variables
├── package.json                    # npm configuration file
├── tsconfig.json                   # TypeScript configuration file
├── Dockerfile                      # Instructions for building Docker image
└── README.md                       # Project documentation
```

## Installation
1. Clone the repository:
   ```
   git clone https://github.com/yourusername/zk-attendance-simulator.git
   ```
2. Navigate to the project directory:
   ```
   cd zk-attendance-simulator
   ```
3. Install dependencies:
   ```
   npm install
   ```

## Usage
1. Start the server:
   ```
   npm start
   ```
2. Access the API at `http://localhost:3000`.

### Using Docker Compose (development)
The repository includes a `docker-compose.yml` that starts the app in development mode (it uses `ts-node` so you can edit code locally and see changes without rebuilding the image).

1. Start the dev container:
   ```bash
   docker-compose up --build
   ```
2. Stop it:
   ```bash
   docker-compose down
   ```

MySQL configuration for Docker Compose
------------------------------------
This project includes a MySQL service in `docker-compose.yml` for persistence.

By default the docker-compose sets up:
- MYSQL_DATABASE=zk_simulator
- MYSQL_USER=zk
- MYSQL_PASSWORD=zkpassword

If you want to start the complete stack including MySQL locally, run:
```bash
docker-compose up --build
```

The Node application will connect to the MySQL server using the environment variables set in the Compose file. If you prefer using an external database, set the following env variables in your environment before starting:
- DB_HOST
- DB_PORT
- DB_USER
- DB_PASSWORD
- DB_NAME

UI (admin) & endpoints
-----------------------
Visit `http://localhost:3000/` in your browser to open the Simulator Control Panel (UI) that allows you to:
- View and manage users
- View device state and attendance
- Enroll and delete users
- Push attendance events
- Set device time and disable device

Note: The compose file mounts your local workspace into the container so changes take effect immediately. For production deployment, consider adding a `build` script (`tsc`) and a production Dockerfile/compose profile that runs `node dist/server.js` instead of `ts-node`.
### Connecting via TCP/UDP (ZKTeco client compatibility)
The ZKTeco SDK (and most attendance clients) use TCP port 4370 for device communication; discovery/broadcast may happen via UDP as well. To allow a real client to connect:

- Expose the port(s) through Docker Compose (we set `4370/tcp` and `4370/udp` in `docker-compose.yml`).
- If you're testing from another machine on the same host, ensure that Docker's networking allows access to the container. On Linux you can use `network_mode: host` if you prefer (this exposes container ports as host ports), or map the ports as done in the compose file.

Quick connection tests (replace `HOST` with your machine IP or `localhost` if running locally):

TCP test (raw socket):
```bash
# Connect using netcat to the emulator
nc HOST 4370
```

UDP discovery test (send a broadcast and watch logs):
```bash
echo -n "whois" | nc -u -w1 255.255.255.255 4370
```

If your client checks for a device by performing a discovery handshake, you can capture that packet in logs and respond to it inside the UDP handler of the simulator (we haven't implemented an advanced UDP discovery handshake in this repo but can add it).

### Full Protocol Emulation (ZKTeco compatibility)
This repository now includes a binary protocol emulator that approximates the ZKTeco device binary packet format.

Features:
- Adapted binary packet framing (signature, command, sessionId, payload length, CRC16).
- Command handlers for `Connect`, `GetDeviceInfo`, `GetUsers`, `GetAttendance`, and `KeepAlive`.
- UDP discovery listener that replies to broadcast discovery packets with device info.
- A test client (`src/test-client/testClient.ts`) that demonstrates how to connect and request data.

How to test with the included test client:
```bash
# From the repo root
node -e "require('./dist/test-client/testClient.js')"  # after building TS to JS
```
CLI usage:
After building or for development using ts-node:

Run the CLI in development (requires ts-node):
```bash
npm run sim:cli -- push --userId=5 --status=present
```

This will POST to the server's `/simulate/push` route and notify any connected TCP clients. You can also use the CLI for other simulation actions:

- Enroll a user:
   ```bash
   npm run sim:cli -- enroll --userId=10 --name=John
   ```

- Set user info:
   ```bash
   npm run sim:cli -- set-user --userId=10 --name="John Smith"
   ```
- Delete a user:
   ```bash
   npm run sim:cli -- delete-user --userId=10
   ```
- Set device time:
   ```bash
   npm run sim:cli -- time --timestamp=2025-01-01T08:00:00Z
   ```
- Disable/enable device:
   ```bash
   npm run sim:cli -- disable --disabled=true
   ```

HTTP endpoints:
- POST /simulate/push { userId, timestamp, status } — Add an attendance record and broadcast to connected clients.
- POST /simulate/enroll { userId, name } — Enroll a user in the device.
- POST /simulate/time { timestamp } — Set the device internal clock.
- POST /simulate/disable { disabled } — Enable/disable the device.
- GET /simulate/state — View current device info (id, name, enabled, deviceTime).

Binary protocol payload formats (JSON inside binary payload):

- EnrollUser (0x13) payload:
   ```json
   { "userId": 100, "name": "John Doe" }
   ```
- SetDeviceTime (0x11) payload:
   ```json
   { "timestamp": "2025-01-01T08:00:00Z" }
   ```
- DisableDevice (0x12) payload:
   ```json
   { "disabled": true }
   ```
- PushAttendance (0x22) payload (client -> device or server->client):
   ```json
   { "userId": 100, "timestamp": "2025-01-01T08:00:00Z", "status": "present" }
   ```

When the server broadcasts PushAttendance to connected clients, the payload contains an additional `id` field:
```json
{ "id": 1700816112345, "userId": 100, "timestamp": "2025-01-01T08:00:00Z", "status": "present" }
```

- DeleteUser (0x14) payload:
   ```json
   { "userId": 123 }
   ```
- SetUserInfo (0x15) payload:
   ```json
   { "userId": 123, "name": "New Name" }
   ```



How to test with a TCP client (raw):
```bash
# Connect with netcat
nc localhost 4370
# This will not be easy for binary testing; prefer the test client for binary frames.
```

Notes:
- This emulation is a best-effort protocol emulation — to make a device fully compatible with `zkemkeeper.dll` the exact protocol must be implemented (including session challenge handling, commands IDs/arguments, and checksums). This implementation uses a documented, testable packet format and handlers that are straightforward to extend to match device-specific packet encodings.
### Using Docker Compose (production)
To run the application in a production-like environment using the compiled JavaScript:

1. Build the project locally (or Docker will build it in the image):
   ```bash
   npm run build
   ```
2. Start the production image via Docker Compose (uses the `production` profile):
   ```bash
   docker-compose --profile production up --build -d
   ```
3. Stop the production container(s):
   ```bash
   docker-compose --profile production down
   ```

Notes:
- The production compose service doesn't mount the local directory, and runs `node dist/server.js` inside a minimal runtime image. It uses the multi-stage Dockerfile to keep the final image small.
- Use `npm run start:prod` to run the compiled application locally (outside of Docker).

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any improvements or features.

## License
This project is licensed under the MIT License.