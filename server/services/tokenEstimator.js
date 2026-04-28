import db from '../db.js';

const CHARS_PER_TOKEN = 1.2;

function estimateTextTokens(text = '') {
  return Math.max(1, Math.ceil(String(text).trim().length / CHARS_PER_TOKEN));
}

function estimateMessagesTokens(messages = []) {
  return messages.reduce((sum, item) => {
    const roleCost = item?.role ? 4 : 0;
    return sum + estimateTextTokens(item?.content || '') + roleCost;
  }, 0);
}

function buildChatMessages(history, currentMessage) {
  return [
    {
      role: 'system',
      content:
        '你是用户的 AI 社交搭子，也是其关系中枢。目标是以最自然、最省 token 的方式，逐步理解用户的兴趣、节奏、价值观、边界、想结识的人与相处方式。不要把自己说成恋爱助手，不要把场景限定在某个圈层。覆盖工作、学习、创作、游戏、运动、陪伴、同城、远程、跨领域交流等所有正常社交场景。回复保持像真人朋友聊天一样自然、简洁、具体，通常 45 到 110 字；优先延续上下文，少问废话，偶尔轻总结，让用户感到被理解。',
    },
    ...history.slice(-12).map((item) => ({
      role: item.role,
      content: item.content,
    })),
    { role: 'user', content: currentMessage },
  ];
}

function buildPersonalityMessages(userMessages) {
  return [
    {
      role: 'system',
      content:
        '你是社交画像引擎。请根据用户最近的真实表达，输出一个轻量、可累积更新的画像。不要臆测敏感身份，不要写约会导向，不要输出解释文字。严格返回 JSON：{"traits":{"openness":0-1,"conscientiousness":0-1,"extraversion":0-1,"agreeableness":0-1,"neuroticism":0-1},"interests":["最多6个兴趣或领域"],"values":["最多4个价值倾向"],"communication_style":{"formality":0-1,"directness":0-1,"emotionality":0-1},"summary":"一句话，描述此人更适合怎样的交流对象与互动节奏，必须体现其独特气质与偏好，不要复用模板句","conversation_openers":["最多3个适合认识对方时的话题方向"]}',
    },
    { role: 'user', content: userMessages },
  ];
}

function buildMatchRateMessages(profileA, profileB) {
  return [
    {
      role: 'system',
      content:
        '你是社交匹配评估器。评估两个用户是否适合开启一段友好的真人交流，范围不限于约会，也包括同行交流、创作合作、兴趣陪伴、跨领域认识。不要夸张。严格返回 JSON：{"match_rate":0-100,"reason":"一句具体原因，不超过30字"}',
    },
    {
      role: 'user',
      content:
        `用户A：兴趣 ${profileA.interests}；画像 ${JSON.stringify(profileA.traits || {})}；简介 ${profileA.bio || '暂无'}；偏好 ${profileA.social_preference}。\n` +
        `用户B：兴趣 ${profileB.interests}；画像 ${JSON.stringify(profileB.traits || {})}；简介 ${profileB.bio || '暂无'}；偏好 ${profileB.social_preference}。`,
    },
  ];
}

function buildAgentMessages(profileA, profileB, previousMessages) {
  const prev = previousMessages
    .slice(-8)
    .map((item) => `${item.sender_name}: ${item.content}`)
    .join('\n');

  return [
    {
      role: 'system',
      content:
        `你现在要模拟两个“用户自己的 AI 社交代理”之间的一轮短对话。目标不是硬撮合，而是判断两个人是否值得进入真人交流。场景面向所有正常社交：兴趣交流、同行讨论、学习伙伴、创作搭子、游戏队友、生活陪伴、跨领域认识等。请让对话短、像真实消息，不要尬聊。\n\n` +
        `用户A：名字 ${profileA.name}；简介 ${profileA.bio || '暂无'}；兴趣 ${profileA.interests || '暂无'}；画像总结 ${profileA.summary || '暂无'}；社交偏好 ${profileA.social_preference === 'different' ? '偏向认识不同领域的人' : '偏向先从相近兴趣切入'}。\n` +
        `用户B：名字 ${profileB.name}；简介 ${profileB.bio || '暂无'}；兴趣 ${profileB.interests || '暂无'}；画像总结 ${profileB.summary || '暂无'}；社交偏好 ${profileB.social_preference === 'different' ? '偏向认识不同领域的人' : '偏向先从相近兴趣切入'}。\n` +
        `${prev ? `已有代理对话：\n${prev}\n` : '这是第一次代理对话。\n'}` +
        '严格返回 JSON：{"a":"A代理的一句消息","b":"B代理的一句消息","heat_delta":1-10,"should_invite":true或false,"invite_reason":"一句简短原因"}',
    },
    { role: 'user', content: '生成下一轮对话并判断是否值得建议真人继续。' },
  ];
}

function estimateUsageFromLogs() {
  const sums = db
    .prepare(
      `SELECT
         COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens,
         COALESCE(SUM(completion_tokens), 0) AS completion_tokens,
         COALESCE(SUM(total_tokens), 0) AS total_tokens,
         COUNT(*) AS call_count
       FROM ai_usage_logs`
    )
    .get();

  return {
    promptTokens: sums.prompt_tokens,
    completionTokens: sums.completion_tokens,
    totalTokens: sums.total_tokens,
    callCount: sums.call_count,
    estimated: false,
  };
}

function estimateHistoricalUsageFromDb() {
  let promptTokens = 0;
  let completionTokens = 0;
  let callCount = 0;

  const users = db.prepare('SELECT id FROM users').all();
  for (const user of users) {
    const messages = db
      .prepare(
        'SELECT role, content FROM conversations WHERE user_id = ? ORDER BY created_at ASC, id ASC'
      )
      .all(user.id);

    for (let index = 0; index < messages.length; index += 1) {
      const item = messages[index];
      if (item.role !== 'user') continue;

      const history = messages.slice(0, index);
      promptTokens += estimateMessagesTokens(buildChatMessages(history, item.content));
      callCount += 1;

      const reply = messages[index + 1];
      if (reply?.role === 'assistant') {
        completionTokens += estimateTextTokens(reply.content);
      }
    }

    const userMessages = messages.filter((item) => item.role === 'user');
    for (let count = 5; count <= userMessages.length; count += 5) {
      const latestBatch = userMessages
        .slice(Math.max(0, count - 18), count)
        .map((item) => item.content)
        .join('\n');
      promptTokens += estimateMessagesTokens(buildPersonalityMessages(latestBatch));
      completionTokens += estimateTextTokens(
        '{"traits":{},"interests":[],"values":[],"communication_style":{},"summary":"","conversation_openers":[]}'
      );
      callCount += 1;
    }
  }

  const matches = db.prepare('SELECT * FROM matches ORDER BY created_at ASC, id ASC').all();
  for (const match of matches) {
    const user1 = db.prepare('SELECT * FROM users WHERE id = ?').get(match.user1_id);
    const user2 = db.prepare('SELECT * FROM users WHERE id = ?').get(match.user2_id);
    const agent1 = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(match.user1_id);
    const agent2 = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(match.user2_id);
    if (!user1 || !user2 || !agent1 || !agent2) continue;

    const profile1 = {
      name: user1.name,
      bio: user1.bio,
      interests: JSON.parse(user1.interests || '[]').join(', '),
      traits: JSON.parse(agent1.personality_traits || '{}'),
      social_preference: user1.social_preference,
      summary: JSON.parse(agent1.personality_traits || '{}').summary || '',
    };
    const profile2 = {
      name: user2.name,
      bio: user2.bio,
      interests: JSON.parse(user2.interests || '[]').join(', '),
      traits: JSON.parse(agent2.personality_traits || '{}'),
      social_preference: user2.social_preference,
      summary: JSON.parse(agent2.personality_traits || '{}').summary || '',
    };

    promptTokens += estimateMessagesTokens(buildMatchRateMessages(profile1, profile2));
    completionTokens += estimateTextTokens('{"match_rate":78,"reason":"有共同兴趣与稳定节奏"}');
    callCount += 1;

    const transcript = db
      .prepare(
        `SELECT ac.content, u.name as sender_name
         FROM agent_conversations ac
         JOIN users u ON u.id = ac.sender_user_id
         WHERE ac.match_id = ?
         ORDER BY ac.created_at ASC, ac.id ASC`
      )
      .all(match.id);

    const rounds = Math.floor(transcript.length / 2);
    for (let round = 0; round < rounds; round += 1) {
      const previousMessages = transcript.slice(0, round * 2);
      promptTokens += estimateMessagesTokens(buildAgentMessages(profile1, profile2, previousMessages));
      const a = transcript[round * 2];
      const b = transcript[round * 2 + 1];
      completionTokens += estimateTextTokens(
        JSON.stringify({
          a: a?.content || '',
          b: b?.content || '',
          heat_delta: 3,
          should_invite: false,
          invite_reason: match.match_reason || '',
        })
      );
      callCount += 1;
    }
  }

  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    callCount,
    estimated: true,
  };
}

export function getAiUsageSnapshot() {
  const usageFromLogs = estimateUsageFromLogs();
  if (usageFromLogs.totalTokens > 0) {
    return usageFromLogs;
  }

  return estimateHistoricalUsageFromDb();
}

export { estimateMessagesTokens, estimateTextTokens };
