import { Router } from 'express';
import db from '../db.js';
import authMiddleware from '../middleware/auth.js';
import {
  assessMatchingReadiness,
  chatWithUser,
  extractPersonaCard,
  extractPersonality,
  safeJsonParse,
} from '../services/ai.js';
import { getAnimalAvatarMeta, recommendAnimalAvatar } from '../services/animalAvatar.js';
import { getProfileModes, resolveAutoProfileFields } from '../services/profileAutoFill.js';
import { assessLearningProgress } from '../services/learningProgress.js';

const router = Router();
router.use(authMiddleware);

function recommendAndPersistAvatar(userId, { force = false } = {}) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
  if (!user || !agent) return null;

  if (!force && user.avatar_source === 'manual' && user.avatar_id) {
    return {
      avatarId: user.avatar_id,
      avatarSource: 'manual',
      avatar: getAnimalAvatarMeta(user.avatar_id),
    };
  }

  const traits = JSON.parse(agent.personality_traits || '{}');
  const communicationStyle = JSON.parse(agent.communication_style || '{}');
  const interests = JSON.parse(user.interests || '[]');
  const history = db
    .prepare(
      `SELECT content
       FROM conversations
       WHERE user_id = ? AND role = 'user'
       ORDER BY created_at DESC, id DESC
       LIMIT 8`
    )
    .all(userId)
    .map((item) => item.content)
    .reverse();

  const avatar = recommendAnimalAvatar({
    name: user.name || '',
    interests,
    summary: traits.summary || user.bio || '',
    traits,
    communicationStyle,
    history,
  });

  if (!avatar) return null;

  db.prepare('UPDATE users SET avatar_id = ?, avatar_source = ? WHERE id = ?').run(
    avatar.id,
    'ai',
    userId
  );

  return {
    avatarId: avatar.id,
    avatarSource: 'ai',
    avatar,
  };
}

function buildUserProfileSnapshot(user, agent) {
  const interests = safeJsonParse(user?.interests, []);
  const traits = safeJsonParse(agent?.personality_traits, {});
  const communicationStyle = safeJsonParse(agent?.communication_style, {});
  const personaCard = safeJsonParse(agent?.persona_card, {});
  const relationalProfile = safeJsonParse(agent?.relational_profile, {});

  return {
    id: user?.id,
    name: user?.name || '',
    bio: user?.bio || '',
    city: user?.city || '',
    occupation: user?.occupation || '',
    gender: user?.gender || '',
    interests: interests.join(', '),
    interestsArr: interests,
    traits,
    mbti: traits.mbti || '',
    communication_style: communicationStyle,
    social_preference: user?.social_preference || 'similar',
    summary: traits.summary || user?.bio || '',
    persona_card: personaCard,
    worldview_hypothesis: relationalProfile,
  };
}

async function refreshAgentIntelligence({ userId, history, req }) {
  const userMessageCount = history.filter((item) => item.role === 'user').length;
  let latestUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  let latestAgent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
  const nowIso = new Date().toISOString();
  const shouldRefreshCoreProfile =
    userMessageCount >= 3 &&
    (userMessageCount % 3 === 0 || !latestAgent?.persona_card || latestAgent.persona_card === '{}');
  const shouldRefreshPersonaCard =
    userMessageCount >= 4 &&
    (userMessageCount % 6 === 0 || !latestAgent?.persona_card || latestAgent.persona_card === '{}');
  const shouldRefreshReadiness =
    userMessageCount >= 4 &&
    (userMessageCount % 6 === 0 || !latestAgent?.matching_readiness || latestAgent.matching_readiness === '{}');

  if (shouldRefreshCoreProfile) {
    const personality = await extractPersonality(history, userId);
    if (personality) {
      const mergedTraits = {
        ...(personality.traits || {}),
        mbti: personality.mbti || '',
        summary: personality.summary || '',
        values: personality.values || [],
        conversation_openers: personality.conversation_openers || [],
      };

      db.prepare(
        'UPDATE ai_agents SET personality_traits = ?, communication_style = ?, relational_profile = ? WHERE user_id = ?'
      ).run(
        JSON.stringify(mergedTraits),
        JSON.stringify(personality.communication_style || {}),
        JSON.stringify(personality.worldview_hypothesis || {}),
        userId
      );

      if (personality.interests?.length) {
        const currentInterests = safeJsonParse(latestUser?.interests, []);
        const mergedInterests = [...new Set([...currentInterests, ...personality.interests])].slice(0, 12);
        db.prepare('UPDATE users SET interests = ? WHERE id = ?').run(JSON.stringify(mergedInterests), userId);
      }

      latestUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      latestAgent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
      const modes = getProfileModes(latestUser);
      const nextProfileInput = {
        bio: latestUser.bio,
        city: modes.city === 'auto' ? personality.city || latestUser.city : latestUser.city,
        occupation: modes.occupation === 'auto' ? personality.occupation || latestUser.occupation : latestUser.occupation,
      };

      const autoFields = await resolveAutoProfileFields({
        user: {
          ...latestUser,
          bio: nextProfileInput.bio,
          city: nextProfileInput.city,
          occupation: nextProfileInput.occupation,
        },
        agent: latestAgent,
        profile: nextProfileInput,
        profileModes: modes,
        req,
      });

      db.prepare(
        `UPDATE users
         SET bio = ?, city = ?, occupation = ?, bio_mode = ?, city_mode = ?, occupation_mode = ?
         WHERE id = ?`
      ).run(
        autoFields.bio,
        autoFields.city,
        autoFields.occupation,
        autoFields.profileModes.bio,
        autoFields.profileModes.city,
        autoFields.profileModes.occupation,
        userId
      );
    }
  }

  latestUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  latestAgent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);

  const profileSnapshot = buildUserProfileSnapshot(latestUser, latestAgent);
  let personaCard = safeJsonParse(latestAgent?.persona_card, {});
  if (shouldRefreshPersonaCard) {
    personaCard = await extractPersonaCard({
      conversationHistory: history,
      userProfile: profileSnapshot,
      userId,
    });
    db.prepare('UPDATE ai_agents SET persona_card = ?, persona_refreshed_at = ? WHERE user_id = ?').run(
      JSON.stringify(personaCard || {}),
      nowIso,
      userId
    );
  }

  let readiness = safeJsonParse(latestAgent?.matching_readiness, {});
  if (shouldRefreshReadiness) {
    readiness = await assessMatchingReadiness({
      conversationHistory: history,
      userProfile: { ...profileSnapshot, persona_card: personaCard },
      personaCard,
      userId,
    });
    db.prepare('UPDATE ai_agents SET matching_readiness = ?, readiness_refreshed_at = ? WHERE user_id = ?').run(
      JSON.stringify(readiness || {}),
      nowIso,
      userId
    );
  }
}

router.get('/profile', (req, res) => {
  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(req.userId);
  if (!agent) return res.status(404).json({ message: '未找到智能体' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (user?.is_guest) {
    return res.json({
      success: true,
      data: {
        ...agent,
        personality_traits: {
          summary: '演示模式下，虾会展示一套虚拟画像，帮助你快速感受对话与理解进度。',
          mbti: 'INTJ',
          values: ['好奇心', '边界感', '长期主义'],
        },
        communication_style: { formality: 0.52, directness: 0.68, emotionality: 0.46 },
        persona_card: {
          vibe: '偏理性、喜欢高信息密度对话',
          energy: '先观察，再快速进入有效交流',
        },
        matching_readiness: { readiness: 38, should_invite: false },
        relational_profile: { worldview_hypothesis: '更容易被有方向感的人吸引' },
        learning_progress: 42,
        progress_dimensions: [
          { key: 'identity', progress: 60 },
          { key: 'rhythm', progress: 34 },
          { key: 'interests', progress: 72 },
          { key: 'personality', progress: 48 },
          { key: 'preference', progress: 26 },
        ],
      },
    });
  }
  const history = db
    .prepare('SELECT role, content FROM conversations WHERE user_id = ? ORDER BY created_at ASC')
    .all(req.userId);
  const progress = assessLearningProgress({ user, agent, history });

  db.prepare('UPDATE ai_agents SET learning_progress = ?, progress_dimensions = ? WHERE user_id = ?').run(
    progress.overall,
    JSON.stringify(progress.dimensions),
    req.userId
  );

  agent.personality_traits = JSON.parse(agent.personality_traits);
  agent.communication_style = JSON.parse(agent.communication_style);
  agent.persona_card = safeJsonParse(agent.persona_card, {});
  agent.matching_readiness = safeJsonParse(agent.matching_readiness, {});
  agent.relational_profile = safeJsonParse(agent.relational_profile, {});
  agent.learning_progress = progress.overall;
  agent.progress_dimensions = progress.dimensions;

  res.json({ success: true, data: agent });
});

router.post('/message', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ message: '消息不能为空' });

  try {
    const user = db
      .prepare('SELECT id, is_guest, guest_message_count, guest_message_limit FROM users WHERE id = ?')
      .get(req.userId);
    if (!user) return res.status(404).json({ message: '用户不存在' });
    if (user.is_guest && user.guest_message_count >= user.guest_message_limit) {
      return res.status(403).json({ message: '访客体验已达上限，请注册后继续和虾深入聊天' });
    }

    // Save user message
    const userInsert = db
      .prepare('INSERT INTO conversations (user_id, role, content) VALUES (?, ?, ?)')
      .run(req.userId, 'user', message);
    if (user.is_guest) {
      db.prepare('UPDATE users SET guest_message_count = guest_message_count + 1 WHERE id = ?').run(req.userId);
    }

    // Get conversation history
    const history = db.prepare(
      'SELECT role, content FROM conversations WHERE user_id = ? ORDER BY created_at ASC'
    ).all(req.userId);

    // Get AI response
    const aiResponse = await chatWithUser(history.slice(0, -1), message, req.userId);

    // Save AI response
    const assistantInsert = db
      .prepare('INSERT INTO conversations (user_id, role, content) VALUES (?, ?, ?)')
      .run(req.userId, 'assistant', aiResponse);

    const historyWithReply = db
      .prepare('SELECT role, content FROM conversations WHERE user_id = ? ORDER BY created_at ASC')
      .all(req.userId);
    const msgCount = historyWithReply.filter((item) => item.role === 'user').length;

    const latestUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    const latestAgent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(req.userId);
    const progress = assessLearningProgress({ user: latestUser, agent: latestAgent, history: historyWithReply });

    db.prepare('UPDATE ai_agents SET learning_progress = ?, progress_dimensions = ? WHERE user_id = ?')
      .run(progress.overall, JSON.stringify(progress.dimensions), req.userId);

    const avatarState = recommendAndPersistAvatar(req.userId);
    const userMessage = db
      .prepare('SELECT id, role, content, created_at as timestamp FROM conversations WHERE id = ?')
      .get(userInsert.lastInsertRowid);
    const assistantMessage = db
      .prepare('SELECT id, role, content, created_at as timestamp FROM conversations WHERE id = ?')
      .get(assistantInsert.lastInsertRowid);

    res.json({
      success: true,
      data: {
        response: aiResponse,
        userMessage,
        assistantMessage,
        learningProgress: progress.overall,
        progressDimensions: progress.dimensions,
        avatar: avatarState,
      },
    });

    if (msgCount >= 3) {
      setImmediate(() => {
        refreshAgentIntelligence({ userId: req.userId, history: historyWithReply, req }).catch((error) => {
          console.error('refreshAgentIntelligence error:', error);
        });
      });
    }
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ message: 'AI 服务暂时不可用，请稍后重试' });
  }
});

router.get('/conversation-history', (req, res) => {
  const history = db.prepare(
    'SELECT role, content, created_at as timestamp FROM conversations WHERE user_id = ? ORDER BY created_at ASC'
  ).all(req.userId).slice(-50);

  res.json({ success: true, data: history });
});

router.post('/recommend-avatar', (req, res) => {
  const avatarState = recommendAndPersistAvatar(req.userId, { force: true });
  if (!avatarState) {
    return res.status(404).json({ message: '未找到可用头像' });
  }

  res.json({ success: true, data: avatarState });
});

router.put('/settings', (req, res) => {
  const { communicationStyle } = req.body;
  if (communicationStyle) {
    db.prepare('UPDATE ai_agents SET communication_style = ? WHERE user_id = ?')
      .run(JSON.stringify(communicationStyle), req.userId);
  }
  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(req.userId);
  agent.personality_traits = JSON.parse(agent.personality_traits);
  agent.communication_style = JSON.parse(agent.communication_style);
  agent.persona_card = safeJsonParse(agent.persona_card, {});
  agent.matching_readiness = safeJsonParse(agent.matching_readiness, {});
  agent.relational_profile = safeJsonParse(agent.relational_profile, {});
  res.json({ success: true, data: agent });
});

export default router;
