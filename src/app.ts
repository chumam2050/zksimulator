import express from 'express';
import { json } from 'body-parser';
import { setRoutes, setDeviceRoutes, setSimulateRoutes } from './routes/index';
import { defaultSimulator } from './services/zktecoNetworkSimulator';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(json());
// Serve UI assets
app.use(express.static('public'));
setRoutes(app);
setDeviceRoutes(app);
setSimulateRoutes(app);

export default app;