import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import agentRoutes from './routes/agent.js';
import matchRoutes from './routes/match.js';
import adminRoutes from './routes/admin.js';
import { ensureMatchingScheduler, runMatchingHeartbeat } from './services/matchingSystem.js';

const app = express();
const PORT = process.env.SERVER_PORT || process.env.API_PORT || 3002;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/ai-agent', agentRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

ensureMatchingScheduler();
runMatchingHeartbeat({ reason: 'server_startup_bootstrap', forceAllActive: true, targetAllEligible: true }).catch((error) => {
  console.error('Initial matching bootstrap failed:', error);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
  console.log(`LAN access: http://<your-ip>:${PORT}`);
});
