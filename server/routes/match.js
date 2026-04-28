import { Router } from 'express';
import authMiddleware from '../middleware/auth.js';
import {
  acceptInvite,
  addDirectMessage,
  deleteUserConnection,
  formatMatch,
  getAgentTranscriptForUser,
  getDirectMessages,
  getMatchDetailForUser,
  listConnections,
  listUserMatches,
  rejectUserMatch,
  triggerUserMatching,
  updateUserMatchNote,
} from '../services/matchingSystem.js';
import db from '../db.js';

const router = Router();
router.use(authMiddleware);

router.post('/trigger-matching', async (req, res) => {
  const result = await triggerUserMatching(req.userId);
  res.json({ success: true, data: result });
});

router.get('/my-matches', (req, res) => {
  const { status } = req.query;
  res.json({ success: true, data: listUserMatches(req.userId, status ? String(status) : null) });
});

router.get('/connections', (req, res) => {
  res.json({ success: true, data: listConnections(req.userId) });
});

router.post('/:matchId/invite', (req, res) => {
  res.status(400).json({ message: '邀请由双方的 AI 代理自动发起' });
});

router.post('/:matchId/accept-invite', (req, res) => {
  const result = acceptInvite(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.post('/:matchId/reject', (req, res) => {
  const result = rejectUserMatch(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.put('/:matchId/note', (req, res) => {
  const result = updateUserMatchNote(Number(req.params.matchId), req.userId, req.body?.note);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.delete('/:matchId/connection', (req, res) => {
  const result = deleteUserConnection(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.get('/:matchId/conversations', (req, res) => {
  const result = getAgentTranscriptForUser(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.get('/:matchId/messages', (req, res) => {
  const result = getDirectMessages(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.post('/:matchId/messages', (req, res) => {
  const result = addDirectMessage(Number(req.params.matchId), req.userId, req.body?.content);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.get('/:matchId', (req, res) => {
  const result = getMatchDetailForUser(Number(req.params.matchId), req.userId);
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

export const __matchDebug = {
  formatMatch,
  getUserProfile: (userId) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) return null;
    const match = db.prepare('SELECT * FROM matches WHERE user1_id = ? OR user2_id = ? LIMIT 1').get(userId, userId);
    return match ? formatMatch(match, userId) : { id: user.id, name: user.name };
  },
};

export default router;
