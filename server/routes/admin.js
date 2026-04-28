import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db, { ensureUniquePublicId } from '../db.js';
import authMiddleware from '../middleware/auth.js';
import { getAiUsageSnapshot } from '../services/tokenEstimator.js';
import {
  getActiveAiModelPreset,
  listAiModelPresets,
  setActiveAiModelPreset,
} from '../services/aiModelPresets.js';
import {
  getAiPromptTemplates,
  resetAiPromptTemplates,
  saveAiPromptTemplates,
  testAiModelPreset,
} from '../services/ai.js';
import {
  clearAllMatches,
  getMatchingStrategyPreview,
  getMatchingSystemConfig,
  getMatchingSystemRuntime,
  getMatchingSystemSnapshot,
  listUserMatches,
  runMatchingHeartbeat,
  setMatchingSystemEnabled,
  updateMatchingSystemConfig,
} from '../services/matchingSystem.js';

const PAGE_SIZE = 20;
const router = Router();

router.use(authMiddleware);

router.use((req, res, next) => {
  const user = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(req.userId);
  if (!user || !user.is_admin) {
    return res.status(403).json({ message: '无管理员权限' });
  }
  next();
});

function parseJson(raw, fallback) {
  try {
    return JSON.parse(raw || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function getUserRow(userId) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

function listMatchIdsForUser(userId) {
  return db
    .prepare("SELECT id FROM matches WHERE (user1_id = ? OR user2_id = ?) AND status != 'rejected'")
    .all(userId, userId)
    .map((item) => item.id);
}

function toAdminUser(user) {
  return {
    id: user.id,
    public_id: user.public_id || '',
    shrimp_id: user.shrimp_id || '',
    avatar_id: user.avatar_id || '',
    name: user.name,
    email: user.email,
    created_at: user.created_at,
    subscription_status: user.subscription_status,
    social_preference: user.social_preference,
    bio: user.bio,
    city: user.city || '',
    occupation: user.occupation || '',
    gender: user.gender || '',
    interests: parseJson(user.interests, []),
    is_admin: Boolean(user.is_admin),
    allow_matching: Boolean(user.allow_matching),
    bio_mode: user.bio_mode || 'auto',
    city_mode: user.city_mode || 'auto',
    occupation_mode: user.occupation_mode || 'auto',
  };
}

function buildUserListQuery({ keyword = '', gender = '', sortOrder = 'desc' }) {
  const where = [];
  const params = [];

  if (keyword) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.public_id LIKE ? OR u.shrimp_id LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (gender) {
    where.push('u.gender = ?');
    params.push(gender);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderClause = sortOrder === 'asc' ? 'ORDER BY u.created_at ASC, u.id ASC' : 'ORDER BY u.created_at DESC, u.id DESC';

  return { whereClause, orderClause, params };
}

function getUserCountsByStatus(userId) {
  const base = db
    .prepare(
      `SELECT
         COUNT(*) as total_matches,
         SUM(CASE WHEN status = 'connected' THEN 1 ELSE 0 END) as connected_matches,
         SUM(CASE WHEN status = 'invited' THEN 1 ELSE 0 END) as invited_matches,
         SUM(CASE WHEN status = 'chatting' THEN 1 ELSE 0 END) as chatting_matches
       FROM matches
       WHERE user1_id = ? OR user2_id = ?`
    )
    .get(userId, userId);

  return {
    total_matches: base.total_matches || 0,
    connected_matches: base.connected_matches || 0,
    invited_matches: base.invited_matches || 0,
    chatting_matches: base.chatting_matches || 0,
  };
}

router.get('/overview', (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalConversations = db.prepare('SELECT COUNT(*) as c FROM conversations').get().c;
  const totalMatches = db.prepare('SELECT COUNT(*) as c FROM matches').get().c;
  const connectedMatches = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'connected'").get().c;
  const totalAgentChats = db.prepare('SELECT COUNT(*) as c FROM agent_conversations').get().c;
  const totalMatchTurns = db.prepare('SELECT COUNT(*) as c FROM agent_match_turns').get().c;
  const totalAuditLogs = db.prepare('SELECT COUNT(*) as c FROM ai_audit_logs').get().c;
  const aiUsage = getAiUsageSnapshot();
  const matchingConfig = getMatchingSystemConfig();

  const dailyMessages = db.prepare(`
    SELECT date(created_at) as date, COUNT(*) as count
    FROM conversations
    WHERE created_at >= datetime('now', '-7 days')
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).all();

  res.json({
    success: true,
    data: {
      totalUsers,
      totalConversations,
      totalMatches,
      connectedMatches,
      totalAgentChats,
      totalMatchTurns,
      totalAuditLogs,
      aiCalls: aiUsage.callCount,
      aiTokens: aiUsage.totalTokens,
      aiPromptTokens: aiUsage.promptTokens,
      aiCompletionTokens: aiUsage.completionTokens,
      aiUsageEstimated: aiUsage.estimated,
      dailyMessages,
      activeAiModelPreset: getActiveAiModelPreset(),
      aiModelPresets: listAiModelPresets(),
      promptTemplates: getAiPromptTemplates(),
      matchingSystem: {
        config: matchingConfig,
        runtime: getMatchingSystemRuntime(),
        snapshot: getMatchingSystemSnapshot(),
        strategyPreview: getMatchingStrategyPreview(matchingConfig),
      },
    },
  });
});

router.get('/users', (req, res) => {
  const page = Math.max(1, Number(req.query?.page || 1));
  const keyword = String(req.query?.keyword || '').trim();
  const gender = String(req.query?.gender || '').trim();
  const sortOrder = String(req.query?.sortOrder || 'desc') === 'asc' ? 'asc' : 'desc';
  const offset = (page - 1) * PAGE_SIZE;
  const { whereClause, orderClause, params } = buildUserListQuery({ keyword, gender, sortOrder });

  const total = db
    .prepare(
      `SELECT COUNT(*) as c
       FROM users u
       ${whereClause}`
    )
    .get(...params).c;

  const users = db
    .prepare(
      `SELECT
         u.id, u.public_id, u.shrimp_id, u.avatar_id, u.name, u.email, u.created_at, u.subscription_status,
         u.bio, u.social_preference, u.is_admin, u.city, u.occupation, u.gender, u.allow_matching,
         u.bio_mode, u.city_mode, u.occupation_mode,
         a.learning_progress,
         a.matching_readiness,
         (SELECT COUNT(*) FROM conversations WHERE user_id = u.id AND role = 'user') as message_count,
         (SELECT COUNT(*) FROM ai_usage_logs WHERE user_id = u.id) as ai_call_count,
         (SELECT COUNT(*) FROM ai_audit_logs WHERE user_id = u.id) as audit_count
       FROM users u
       LEFT JOIN ai_agents a ON a.user_id = u.id
       ${whereClause}
       ${orderClause}
       LIMIT ? OFFSET ?`
    )
    .all(...params, PAGE_SIZE, offset);

  res.json({
    success: true,
    data: {
      items: users,
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      },
      filters: {
        keyword,
        gender,
        sortOrder,
      },
    },
  });
});

router.post('/users', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();
  const gender = String(req.body?.gender || '').trim();
  const isAdmin = Boolean(req.body?.is_admin);
  const bio = String(req.body?.bio || '').trim();
  const city = String(req.body?.city || '').trim();
  const occupation = String(req.body?.occupation || '').trim();
  const shrimpId = String(req.body?.shrimp_id || '').trim().toLowerCase();

  if (!name || !email || !password) {
    return res.status(400).json({ message: '请填写昵称、邮箱和密码' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    return res.status(400).json({ message: '该邮箱已存在' });
  }
  if (shrimpId) {
    const handleExists = db.prepare('SELECT id FROM users WHERE shrimp_id = ?').get(shrimpId);
    if (handleExists) {
      return res.status(400).json({ message: '该虾号已存在' });
    }
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const publicId = ensureUniquePublicId();
  const normalizedGender = ['male', 'female', 'other'].includes(gender) ? gender : '';

  const result = db.prepare(
    `INSERT INTO users
     (name, email, password_hash, gender, bio, city, occupation, public_id, shrimp_id, shrimp_id_updated_at, is_admin)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    name,
    email,
    passwordHash,
    normalizedGender,
    bio,
    city,
    occupation,
    publicId,
    shrimpId,
    shrimpId ? new Date().toISOString() : null,
    isAdmin ? 1 : 0
  );

  db.prepare('INSERT INTO ai_agents (user_id) VALUES (?)').run(result.lastInsertRowid);

  res.json({ success: true, data: toAdminUser(getUserRow(result.lastInsertRowid)) });
});

router.put('/settings/ai-model', (req, res) => {
  const presetId = String(req.body?.presetId || '').trim();
  if (!presetId) {
    return res.status(400).json({ message: '请选择模型预设' });
  }

  try {
    const preset = setActiveAiModelPreset(presetId);
    res.json({ success: true, data: preset });
  } catch (error) {
    if (error.message === 'UNKNOWN_AI_MODEL_PRESET') {
      return res.status(400).json({ message: '模型预设不存在' });
    }
    throw error;
  }
});

router.post('/settings/ai-model/test', async (req, res) => {
  const presetId = String(req.body?.presetId || '').trim();
  if (!presetId) {
    return res.status(400).json({ message: '请选择要测试的模型预设' });
  }

  const result = await testAiModelPreset(presetId);
  res.json({ success: true, data: result });
});

router.put('/settings/prompts', (req, res) => {
  const templates = req.body?.templates;
  if (!templates || typeof templates !== 'object') {
    return res.status(400).json({ message: '请提交完整提示词内容' });
  }

  const saved = saveAiPromptTemplates(templates);
  res.json({ success: true, data: saved });
});

router.post('/settings/prompts/reset', (req, res) => {
  res.json({ success: true, data: resetAiPromptTemplates() });
});

router.put('/settings/matching-system', (req, res) => {
  const saved = updateMatchingSystemConfig(req.body || {});
  res.json({
    success: true,
    data: {
      config: saved,
      runtime: getMatchingSystemRuntime(),
      snapshot: getMatchingSystemSnapshot(),
      strategyPreview: getMatchingStrategyPreview(saved),
    },
  });
});

router.post('/settings/matching-system/toggle', async (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  const saved = await setMatchingSystemEnabled(enabled, 'admin_toggle');
  res.json({
    success: true,
    data: {
      config: saved,
      runtime: getMatchingSystemRuntime(),
      snapshot: getMatchingSystemSnapshot(),
      strategyPreview: getMatchingStrategyPreview(saved),
    },
  });
});

router.post('/settings/matching-system/run', async (req, res) => {
  const result = await runMatchingHeartbeat({ reason: 'admin_manual_run', forceAllActive: true, targetAllEligible: true });
  res.json({ success: true, data: result });
});

router.post('/settings/matching-system/clear-matches', (req, res) => {
  const result = clearAllMatches();
  if (result.error) {
    return res.status(result.code || 400).json({ message: result.error });
  }
  res.json({ success: true, data: result.data });
});

router.get('/users/:userId/detail', (req, res) => {
  const userId = Number(req.params.userId);
  const user = getUserRow(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
  const matches = listUserMatches(userId);
  const matchIds = matches.map((item) => Number(item.matchId));
  const placeholders = matchIds.map(() => '?').join(',');

  const conversations = db.prepare(`
    SELECT id, role, content, created_at
    FROM (
      SELECT id, role, content, created_at
      FROM conversations
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    )
    ORDER BY created_at ASC, id ASC
  `).all(userId);

  const directMessages = matchIds.length
    ? db.prepare(`
        SELECT dm.id, dm.match_id, dm.content, dm.created_at, dm.sender_user_id, u.name as sender_name
        FROM direct_messages dm
        JOIN users u ON u.id = dm.sender_user_id
        WHERE dm.match_id IN (${placeholders})
        ORDER BY dm.match_id ASC, dm.created_at ASC, dm.id ASC
      `).all(...matchIds)
    : [];

  const agentConversations = matchIds.length
    ? db.prepare(`
        SELECT ac.id, ac.match_id, ac.content, ac.created_at, ac.sender_user_id, u.name as sender_name
        FROM agent_conversations ac
        JOIN users u ON u.id = ac.sender_user_id
        WHERE ac.match_id IN (${placeholders})
        ORDER BY ac.match_id ASC, ac.created_at ASC, ac.id ASC
      `).all(...matchIds)
    : [];

  const agentMatchTurns = matchIds.length
    ? db.prepare(`
        SELECT id, match_id, round_index, strategy_payload, evaluation_payload, created_at
        FROM agent_match_turns
        WHERE match_id IN (${placeholders})
        ORDER BY match_id ASC, round_index ASC, id ASC
      `).all(...matchIds).map((item) => ({
        ...item,
        strategy_payload: parseJson(item.strategy_payload, {}),
        evaluation_payload: parseJson(item.evaluation_payload, {}),
      }))
    : [];

  const aiUsageLogs = db.prepare(`
    SELECT id, feature, prompt_tokens, completion_tokens, total_tokens, model, estimated, created_at
    FROM ai_usage_logs
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 50
  `).all(userId);

  const aiAuditLogs = db.prepare(`
    SELECT id, feature, model, endpoint, request_payload, response_payload, created_at
    FROM ai_audit_logs
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 50
  `).all(userId).map((item) => ({
    ...item,
    request_payload: parseJson(item.request_payload, {}),
    response_payload: parseJson(item.response_payload, {}),
  }));

  res.json({
    success: true,
    data: {
      user: toAdminUser(user),
      agent: agent
        ? {
            ...agent,
            personality_traits: parseJson(agent.personality_traits, {}),
            communication_style: parseJson(agent.communication_style, {}),
            persona_card: parseJson(agent.persona_card, {}),
            matching_readiness: parseJson(agent.matching_readiness, {}),
            relational_profile: parseJson(agent.relational_profile, {}),
          }
        : null,
      summary: {
        ...getUserCountsByStatus(userId),
        message_count: db.prepare("SELECT COUNT(*) as c FROM conversations WHERE user_id = ? AND role = 'user'").get(userId).c,
        ai_call_count: db.prepare('SELECT COUNT(*) as c FROM ai_usage_logs WHERE user_id = ?').get(userId).c,
        audit_count: db.prepare('SELECT COUNT(*) as c FROM ai_audit_logs WHERE user_id = ?').get(userId).c,
      },
      conversations,
      directMessages,
      agentConversations,
      agentMatchTurns,
      aiUsageLogs,
      aiAuditLogs,
      matches,
      promptTemplates: getAiPromptTemplates(),
    },
  });
});

router.put('/users/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  const user = getUserRow(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const {
    name = user.name,
    email = user.email,
    shrimp_id = user.shrimp_id,
    bio = user.bio,
    city = user.city,
    occupation = user.occupation,
    gender = user.gender,
    subscription_status = user.subscription_status,
    social_preference = user.social_preference,
    is_admin = user.is_admin,
    allow_matching = user.allow_matching,
  } = req.body || {};

  const normalizedShrimpId = String(shrimp_id || '').trim().toLowerCase();
  if (normalizedShrimpId) {
    const exists = db.prepare('SELECT id FROM users WHERE shrimp_id = ? AND id != ?').get(normalizedShrimpId, userId);
    if (exists) {
      return res.status(400).json({ message: '该虾号已存在' });
    }
  }

  db.prepare(`
    UPDATE users
    SET name = ?, email = ?, shrimp_id = ?, bio = ?, city = ?, occupation = ?, gender = ?, subscription_status = ?,
        social_preference = ?, is_admin = ?, allow_matching = ?
    WHERE id = ?
  `).run(
    name,
    email,
    normalizedShrimpId,
    bio,
    city,
    occupation,
    ['male', 'female', 'other'].includes(gender) ? gender : '',
    subscription_status,
    social_preference,
    is_admin ? 1 : 0,
    allow_matching ? 1 : 0,
    userId
  );

  res.json({ success: true, data: toAdminUser(getUserRow(userId)) });
});

router.put('/users/:userId/password', (req, res) => {
  const userId = Number(req.params.userId);
  const user = getUserRow(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const password = String(req.body?.password || '').trim();
  if (!password || password.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId);
  res.json({ success: true });
});

router.post('/users/:userId/clear-history', (req, res) => {
  const userId = Number(req.params.userId);
  const user = getUserRow(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const matchIds = listMatchIdsForUser(userId);

  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM ai_usage_logs WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM ai_audit_logs WHERE user_id = ?').run(userId);
    db.prepare(
      'UPDATE ai_agents SET learning_progress = 0, personality_traits = ?, communication_style = ?, progress_dimensions = ?, persona_card = ?, matching_readiness = ?, relational_profile = ? WHERE user_id = ?'
    ).run('{}', '{"formality":0.5,"directness":0.5,"emotionality":0.5}', '[]', '{}', '{}', '{}', userId);

    if (matchIds.length) {
      const placeholders = matchIds.map(() => '?').join(',');
      db.prepare(`DELETE FROM direct_messages WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM agent_conversations WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM agent_match_turns WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM matches WHERE id IN (${placeholders})`).run(...matchIds);
    }
  });

  transaction();
  res.json({ success: true });
});

router.delete('/users/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  if (userId === req.userId) {
    return res.status(400).json({ message: '不能删除当前管理员账户' });
  }

  const user = getUserRow(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const matchIds = listMatchIdsForUser(userId);

  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM ai_usage_logs WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM ai_audit_logs WHERE user_id = ?').run(userId);

    if (matchIds.length) {
      const placeholders = matchIds.map(() => '?').join(',');
      db.prepare(`DELETE FROM direct_messages WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM agent_conversations WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM agent_match_turns WHERE match_id IN (${placeholders})`).run(...matchIds);
      db.prepare(`DELETE FROM matches WHERE id IN (${placeholders})`).run(...matchIds);
    }

    db.prepare('DELETE FROM ai_agents WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  });

  transaction();
  res.json({ success: true });
});

export default router;
