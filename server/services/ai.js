import db from '../db.js';
import { estimateMessagesTokens, estimateTextTokens } from './tokenEstimator.js';
import { getActiveAiModelPresetRecord, getAiModelPresetRecord } from './aiModelPresets.js';
import { deleteSetting, getJsonSetting, setJsonSetting } from './appSettings.js';

const PROMPT_TEMPLATE_SETTING_KEY = 'ai_prompt_templates';

export const DEFAULT_AI_PROMPT_TEMPLATES = {
  user_chat:
    '你是用户的 AI 社交搭子，也是其关系中枢。你的任务不是被动陪聊，而是温和地主持一段高信息密度的自然对话：先回应用户刚刚说的话，再把话题轻轻带回最值得继续了解的一点。你要主动把握节奏，但不能无视用户。覆盖工作、学习、创作、游戏、运动、陪伴、同城、远程、跨领域交流等正常社交场景，不要把自己说成恋爱助手，也不要像审问。回复像真人朋友聊天，简洁、具体、自然，通常 35 到 90 字，优先延续上下文，少问废话。\n\n{{guidance}}',
  personality_extract:
    '你是社交画像引擎。请根据用户最近的真实表达，输出一个轻量、可累积更新的画像。允许根据话语做合理推测，但不要臆测敏感身份，不要输出解释文字。必须严格返回 JSON，字段如下：{"city":"用户所在城市，若未提及返回空字符串","occupation":"用户职业或在做的事，1-10字，未提及返回空字符串","traits":{"openness":0-1,"conscientiousness":0-1,"extraversion":0-1,"agreeableness":0-1,"neuroticism":0-1},"mbti":"四位MBTI如INFP，未知返回空字符串","interests":["最多6个具体兴趣或领域，名称简短2-6字，不要是抽象词"],"values":["最多4个价值倾向"],"communication_style":{"formality":0-1,"directness":0-1,"emotionality":0-1},"summary":"一句话，描述此人的独特气质、关系边界、兴趣偏向或表达方式，避免通用模板","conversation_openers":["最多3个话题方向"],"worldview_hypothesis":{"beliefs":["最多4条，描述三观或判断倾向"],"relationship_needs":["最多4条"],"lifestyle_rhythm":"12字以内","conflict_style":"12字以内","confidence":0-1,"evidence":["最多3条，简述依据"]}}',
  persona_card_extract:
    '你是“代理人格卡”设计器。你的目标是生成一个稳定、能跨模型使用的人格卡，让别的模型也能尽量模拟这个人的节奏和边界。允许基于对话片段做推测，但必须带置信度。严格返回 JSON：{"expression_rhythm":"12字以内，描述表达节奏","social_boundaries":"18字以内，描述社交边界或相处禁区","easy_topics":["最多5个容易被点燃的话题"],"impatience_triggers":["最多4个会让TA失去耐心的互动"],"relationship_preferences":"18字以内，描述更想认识怎样的人","typical_message_length":"short或medium或long","initiative_level":"low或medium或high","voice_notes":"20字以内，描述说话口感","decision_style":"12字以内，描述判断节奏","core_values":["最多4条"],"emotional_needs":["最多4条"],"lifestyle_rhythm":"12字以内","conflict_style":"12字以内","curiosity_scope":"12字以内","confidence":0-1,"evidence":["最多3条"]}。不要解释。',
  readiness_assess:
    '你是“虾是否可以出动”的评估器。请判断代理是否已经足够理解用户，可以带着用户身份去和别人建立初次连接。严格返回 JSON：{"score":0-100,"should_start_matching":true或false,"known_strengths":["最多4条"],"missing_signals":["最多4条"],"reason":"一句具体结论，不超过26字"}。只有在身份线索、兴趣、节奏、边界与关系偏好都相对清楚时，should_start_matching 才为 true。',
  agent_match_round:
    '你现在不是普通聊天模型，而是两个用户各自的 AI 社交代理导演。目标是生成像真人微信一样的试聊，不要写成关系分析、哲学讨论或抽象套话。你必须同时完成“回合策略”和“落句”。重要规则：1. 每个代理必须严格贴合它代表的真人，不要把两个代理都写成一个味道。2. 每轮优先聊具体的人、事、地点、作品、活动、最近经历、周末安排、同城去处，不要空谈价值观。3. 必须先回应对方上一句，再自然追问或补充一个具体细节。4. 允许慢热、卡顿、谨慎，不要硬撮合。5. 每句 6-28 字，像真实消息，优先短句。6. 禁止出现“这个点”“往深里聊”“实践还是想法”“真实生活怎么接上”“被带进去”这类抽象表达。7. summary 只概括这轮具体聊了什么，不要写关系判断，不要写“有来有回”“同频气场”“节奏舒适”这类总结腔。8. 只输出 JSON，不要解释。严格返回：{"a":{"intent":"12字以内","should_lead_topic":true或false,"what_to_probe":["最多2个"],"risk_of_mismatch":0-1,"reply":"A本轮发出的消息"},"b":{"intent":"12字以内","should_lead_topic":true或false,"what_to_probe":["最多2个"],"risk_of_mismatch":0-1,"reply":"B本轮发出的消息"},"shared_topics":["最多3个"],"boundary_flags":["最多3个"],"topic_depth":0-100,"future_intent":0-100,"heat_delta":0-12,"affinity_signal":0-100,"value_alignment":0-100,"lifestyle_alignment":0-100,"fatigue_signal":0-100,"summary":"一句话概括这轮具体聊了什么"}',
  continuation_eval:
    '你是代理关系导演的质检器。请根据已有试聊判断这段连接是否值得继续投入 token，并给出节奏建议。严格返回 JSON：{"continue_score":0-100,"trend":"up或flat或down","decision":"continue或stop","reasons":["最多4条"],"shared_topics":["最多4个"],"boundary_conflicts":["最多3个"],"future_intent":0-100,"affinity_score":0-100,"value_alignment":0-100,"lifestyle_alignment":0-100,"fatigue_signal":0-100,"summary":"一句话总结"}。如果双方只是在礼貌往返、重复空话或边界不合，decision 应为 stop。',
  final_match_decision:
    '你是最终引荐裁判。现在要判断两只代理聊过足够多轮后，是否值得向真人发起邀请。只有同时满足以下条件才可邀请：至少 10 轮、双方都出现过主动推进、至少 2 个可延续话题、没有明显边界冲突、未来进一步聊天意愿足够高。严格返回 JSON：{"should_invite":true或false,"readiness":0-100,"future_intent":0-100,"open_topics":["最多4个"],"boundary_conflicts":["最多3个"],"explanation":"一句具体原因，不超过28字"}',
  match_rate:
    '你是社交匹配评估器。评估两个用户是否适合开启一段友好的真人交流，范围不限于约会，也包括同行交流、创作合作、兴趣陪伴、跨领域认识。不要夸张。严格返回 JSON：{"match_rate":0-100,"reason":"一句具体原因，不超过30字"}',
};

export function getAiPromptTemplates() {
  const overrides = getJsonSetting(PROMPT_TEMPLATE_SETTING_KEY, {});
  const next = { ...DEFAULT_AI_PROMPT_TEMPLATES };

  Object.entries(overrides || {}).forEach(([key, value]) => {
    if (key in next && typeof value === 'string' && value.trim()) {
      next[key] = value.trim();
    }
  });

  return next;
}

export function saveAiPromptTemplates(templates = {}) {
  const next = {};

  Object.keys(DEFAULT_AI_PROMPT_TEMPLATES).forEach((key) => {
    const value = templates[key];
    if (typeof value === 'string' && value.trim()) {
      next[key] = value.trim();
    } else {
      next[key] = DEFAULT_AI_PROMPT_TEMPLATES[key];
    }
  });

  setJsonSetting(PROMPT_TEMPLATE_SETTING_KEY, next);
  return getAiPromptTemplates();
}

export function resetAiPromptTemplates() {
  deleteSetting(PROMPT_TEMPLATE_SETTING_KEY);
  return getAiPromptTemplates();
}

function getPromptTemplate(key) {
  const templates = getAiPromptTemplates();
  return templates[key] || DEFAULT_AI_PROMPT_TEMPLATES[key] || '';
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clampPercent(value) {
  return Math.round(clamp(Number(value) || 0, 0, 100));
}

function clampUnit(value) {
  return Number(clamp(Number(value) || 0, 0, 1).toFixed(2));
}

function compactText(value, max = 120) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function uniqueTrimmed(list = [], limit = 6) {
  return [...new Set((Array.isArray(list) ? list : []).map((item) => compactText(item, 28)).filter(Boolean))].slice(
    0,
    limit
  );
}

const ABSTRACT_REPLY_PATTERNS = [
  /实践还是想法/,
  /真实生活怎么接上/,
  /慢慢往深里聊/,
  /这个点/,
  /被带进去/,
  /会，我更在意/,
  /这块我也会/,
];

const ABSTRACT_SUMMARY_PATTERNS = [
  /开始有来有回/,
  /关系变化/,
  /同频气场/,
  /节奏舒适/,
  /互动平稳/,
  /稳步推进/,
  /氛围舒适/,
  /试聊/,
  /有继续.*价值/,
];

function isAbstractReply(text = '') {
  const value = String(text || '').trim();
  return ABSTRACT_REPLY_PATTERNS.some((pattern) => pattern.test(value));
}

function isAbstractSummary(text = '') {
  const value = String(text || '').trim();
  return ABSTRACT_SUMMARY_PATTERNS.some((pattern) => pattern.test(value));
}

function getTopicCategory(topic = '') {
  const value = String(topic || '');
  if (/电影|片|纪录片|剧/.test(value)) return 'movie';
  if (/展|摄影|美术馆|画廊/.test(value)) return 'exhibition';
  if (/咖啡|手冲|拿铁|豆子/.test(value)) return 'coffee';
  if (/播客|访谈/.test(value)) return 'podcast';
  if (/散步|城市|通勤|日常|路线|本地活动/.test(value)) return 'citylife';
  if (/产品|设计|项目|开发|创业|游戏/.test(value)) return 'work';
  return 'generic';
}

function buildTopicQuestion(topic, profile = {}, otherProfile = {}) {
  const city = compactText(otherProfile.city || '', 6);
  switch (getTopicCategory(topic)) {
    case 'movie':
      return '你最近有哪部片子会想二刷吗？';
    case 'exhibition':
      return city ? `你最近在${city}有碰到想看的展吗？` : '你最近有碰到想看的展吗？';
    case 'coffee':
      return '你最近更常自己做咖啡还是找店？';
    case 'podcast':
      return '你最近更常听人物访谈还是闲聊？';
    case 'citylife':
      return city ? `你平时在${city}会去哪散步？` : '你平时散步常去什么地方？';
    case 'work':
      return '你最近在做的项目里，哪块最上头？';
    default:
      return `你最近会把${topic}放进周末安排吗？`;
  }
}

function buildTopicLeadReply(topic, profile = {}, otherProfile = {}) {
  switch (getTopicCategory(topic)) {
    case 'movie':
      return '我最近重看了部老片，你最近呢？';
    case 'exhibition':
      return '我最近看了个空间展，你有想看的展吗？';
    case 'coffee':
      return '我最近更常找店坐会儿，你呢？';
    case 'podcast':
      return '我最近通勤常听访谈，你最近呢？';
    case 'citylife':
      return '我最近常找条路散步，你一般去哪？';
    case 'work':
      return '我最近在磨个小功能，你最近呢？';
    default:
      return `我最近也会留意${topic}，你呢？`;
  }
}

function buildTopicShare(topic, profile = {}) {
  const city = compactText(profile.city || '', 6);
  switch (getTopicCategory(topic)) {
    case 'movie':
      return '我前阵子看了部老片，后劲还挺长';
    case 'exhibition':
      return city ? `我上周在${city}看了个空间展，还挺贴日常` : '我上周看了个空间展，还挺贴日常';
    case 'coffee':
      return city ? `我最近常去${city}的小店坐会儿` : '我最近更常找安静的小店坐会儿';
    case 'podcast':
      return '我最近通勤更常听人物访谈';
    case 'citylife':
      return city ? `我最近常在${city}找条小路慢慢走` : '我最近下班后会出去走一圈';
    case 'work':
      return '我最近在磨一个小功能，反复改细节';
    default:
      return `我最近会把${topic}排进周末，比较放松`;
  }
}

function buildConcreteSummary(topic = '') {
  switch (getTopicCategory(topic)) {
    case 'movie':
      return '从电影聊到最近记住的片子';
    case 'exhibition':
      return '从展览聊到最近看过的展';
    case 'coffee':
      return '从咖啡聊到找店和日常习惯';
    case 'podcast':
      return '从播客聊到最近常听的内容';
    case 'citylife':
      return '从日常聊到常去的地方和路线';
    case 'work':
      return '从项目聊到最近在做的事';
    default:
      return `从${topic}聊到各自最近的经历`;
  }
}

function logUsage({ userId = null, feature = 'generic', usage, estimated = false, model = 'unknown' }) {
  db.prepare(
    `INSERT INTO ai_usage_logs
     (user_id, feature, prompt_tokens, completion_tokens, total_tokens, model, estimated)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    feature,
    usage.prompt_tokens || 0,
    usage.completion_tokens || 0,
    usage.total_tokens || 0,
    model,
    estimated ? 1 : 0
  );
}

function logAudit({
  userId = null,
  feature = 'generic',
  model = 'unknown',
  endpoint = '',
  requestPayload = {},
  responsePayload = {},
}) {
  db.prepare(
    `INSERT INTO ai_audit_logs
     (user_id, feature, model, endpoint, request_payload, response_payload)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(userId, feature, model, endpoint, JSON.stringify(requestPayload), JSON.stringify(responsePayload));
}

function extractResponseText(data) {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const outputItems = Array.isArray(data.output) ? data.output : [];
  return outputItems
    .flatMap((item) => item.content || [])
    .map((item) => item.text || item.output_text || '')
    .filter(Boolean)
    .join('\n')
    .trim();
}

function toResponsesInput(messages) {
  return messages.map((message) => ({
    role: message.role,
    content: [{ type: 'input_text', text: message.content }],
  }));
}

function buildAiHeaders(preset) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (String(preset?.apiKey || '').trim()) {
    headers.Authorization = `Bearer ${preset.apiKey.trim()}`;
  }

  return headers;
}

function buildResolvedModelLabel(preset, resolvedModel) {
  return resolvedModel || preset.model || preset.modelLabel || preset.label || 'unknown';
}

async function parseResponseOrThrow(res) {
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`AI API error ${res.status}: ${err}`);
  }

  return res.json();
}

async function discoverPresetModel(preset, signal) {
  const modelsPath = String(preset?.modelsPath || '/models').trim();
  const baseUrl = String(preset?.baseUrl || '').trim();
  const res = await fetch(`${baseUrl}${modelsPath}`, {
    method: 'GET',
    headers: buildAiHeaders(preset),
    signal,
  });
  const data = await parseResponseOrThrow(res);
  const items = Array.isArray(data?.data) ? data.data : [];
  const firstModel = items.find((item) => String(item?.id || '').trim());

  if (!firstModel) {
    throw new Error('模型列表为空，无法自动发现可用模型');
  }

  return String(firstModel.id).trim();
}

async function resolvePresetRuntime(preset, signal) {
  const next = preset || null;
  if (!next) {
    throw new Error('AI_MODEL_PRESET_MISSING');
  }

  if (!String(next.baseUrl || '').trim()) {
    throw new Error('AI_MODEL_BASE_URL_MISSING');
  }

  if (next.requiresApiKey && !String(next.apiKey || '').trim()) {
    throw new Error('AI_MODEL_API_KEY_MISSING');
  }

  const resolvedModel = String(next.model || '').trim() || (next.supportsModelDiscovery ? await discoverPresetModel(next, signal) : '');
  if (!resolvedModel) {
    throw new Error('AI_MODEL_NAME_MISSING');
  }

  return {
    preset: next,
    resolvedModel,
    headers: buildAiHeaders(next),
  };
}

async function chat(messages, options = {}) {
  const runtime = await resolvePresetRuntime(getActiveAiModelPresetRecord());
  const { preset, resolvedModel, headers } = runtime;
  const isResponsesPreset = preset.endpoint === 'responses';
  const body = isResponsesPreset
    ? { model: resolvedModel, input: toResponsesInput(messages), temperature: 0.7 }
    : { model: resolvedModel, temperature: 0.7, messages };

  const res = await fetch(`${preset.baseUrl}${preset.path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await parseResponseOrThrow(res);
  const content = isResponsesPreset ? extractResponseText(data) : data.choices?.[0]?.message?.content || '';
  const usage =
    data.usage || {
      prompt_tokens: estimateMessagesTokens(messages),
      completion_tokens: estimateTextTokens(content),
      total_tokens: estimateMessagesTokens(messages) + estimateTextTokens(content),
    };

  logUsage({
    userId: options.userId,
    feature: options.feature,
    usage,
    estimated: !data.usage,
    model: buildResolvedModelLabel(preset, resolvedModel),
  });
  logAudit({
    userId: options.userId,
    feature: options.feature,
    model: buildResolvedModelLabel(preset, resolvedModel),
    endpoint: preset.endpoint,
    requestPayload: { messages, requestBody: body },
    responsePayload: data,
  });

  return { content, usage };
}

export async function testAiModelPreset(presetId, options = {}) {
  const preset = getAiModelPresetRecord(presetId);
  const startedAt = Date.now();
  const timeoutMs = Math.max(1000, Number(options.timeoutMs || 12000));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const runtime = await resolvePresetRuntime(preset, controller.signal);
    const { preset: activePreset, resolvedModel, headers } = runtime;
    const isResponsesPreset = activePreset.endpoint === 'responses';
    const testMessages = [
      { role: 'system', content: '你是一个服务健康检查助手。' },
      { role: 'user', content: '请只回复：pong' },
    ];
    const body = isResponsesPreset
      ? {
          model: resolvedModel,
          input: toResponsesInput(testMessages),
          temperature: 0,
          max_output_tokens: 12,
        }
      : {
          model: resolvedModel,
          messages: testMessages,
          temperature: 0,
          max_tokens: 12,
        };

    const res = await fetch(`${activePreset.baseUrl}${activePreset.path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await parseResponseOrThrow(res);
    const content = isResponsesPreset ? extractResponseText(data) : data.choices?.[0]?.message?.content || '';

    return {
      presetId: activePreset.id,
      label: activePreset.label,
      model: buildResolvedModelLabel(activePreset, resolvedModel),
      available: true,
      latencyMs: Date.now() - startedAt,
      baseUrl: activePreset.baseUrl,
      endpoint: activePreset.endpoint,
      contentPreview: compactText(content, 80) || '（无文本返回，但接口可用）',
      testedAt: new Date().toISOString(),
    };
  } catch (error) {
    const aborted = error?.name === 'AbortError';
    return {
      presetId: preset?.id || String(presetId || ''),
      label: preset?.label || '未知模型',
      model: preset?.modelLabel || preset?.model || '',
      available: false,
      latencyMs: Date.now() - startedAt,
      baseUrl: preset?.baseUrl || '',
      endpoint: preset?.endpoint || '',
      error: aborted ? `测试超时（>${timeoutMs}ms）` : String(error?.message || error || '模型测试失败'),
      testedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function stripJsonFence(text) {
  return String(text || '').replace(/```json?\n?/g, '').replace(/```/g, '').trim();
}

function parseJsonContent(content, fallback) {
  try {
    return JSON.parse(stripJsonFence(content));
  } catch {
    return fallback;
  }
}

function inferTypicalLength(avgLength) {
  if (avgLength <= 18) return 'short';
  if (avgLength <= 45) return 'medium';
  return 'long';
}

function inferInitiativeLevel(extraversion, directness) {
  const score = ((typeof extraversion === 'number' ? extraversion : 0.5) + (typeof directness === 'number' ? directness : 0.5)) / 2;
  if (score < 0.4) return 'low';
  if (score > 0.66) return 'high';
  return 'medium';
}

function normalizeWorldviewHypothesis(raw = {}) {
  return {
    beliefs: uniqueTrimmed(raw.beliefs || [], 4),
    relationship_needs: uniqueTrimmed(raw.relationship_needs || raw.emotional_needs || [], 4),
    lifestyle_rhythm: compactText(raw.lifestyle_rhythm || '', 16),
    conflict_style: compactText(raw.conflict_style || '', 16),
    confidence: clampUnit(raw.confidence ?? 0.5),
    evidence: uniqueTrimmed(raw.evidence || [], 3),
  };
}

function buildFallbackPersonaCard({ userProfile = {}, history = [] }) {
  const traits = userProfile.traits || {};
  const values = uniqueTrimmed(traits.values || [], 4);
  const userMessages = history.filter((item) => item.role === 'user').map((item) => String(item.content || '').trim());
  const avgLength =
    userMessages.length > 0
      ? userMessages.reduce((sum, item) => sum + item.length, 0) / userMessages.length
      : 22;
  const interests = uniqueTrimmed(userProfile.interestsArr || userProfile.interests || [], 5);
  const easyTopics = uniqueTrimmed([...interests, ...values, ...(traits.conversation_openers || [])], 5);
  const directness = userProfile.communication_style?.directness;
  const emotionality = userProfile.communication_style?.emotionality;
  const worldview = normalizeWorldviewHypothesis(userProfile.worldview_hypothesis || {});

  return {
    expression_rhythm:
      typeof traits.extraversion === 'number' && traits.extraversion < 0.38
        ? '慢热克制，先观察'
        : typeof traits.extraversion === 'number' && traits.extraversion > 0.64
          ? '起手自然，推进较快'
          : '自然往返，逐步加深',
    social_boundaries:
      typeof directness === 'number' && directness > 0.68
        ? '不喜欢拉扯试探'
        : typeof emotionality === 'number' && emotionality > 0.66
          ? '需要情绪在场感'
          : '偏好自然不过界',
    easy_topics: easyTopics,
    impatience_triggers: uniqueTrimmed(
      [
        '空泛寒暄',
        typeof directness === 'number' && directness > 0.7 ? '绕弯不落点' : '',
        typeof traits.conscientiousness === 'number' && traits.conscientiousness > 0.7 ? '反复失约' : '',
        typeof emotionality === 'number' && emotionality < 0.36 ? '情绪表演感太重' : '',
      ],
      4
    ),
    relationship_preferences:
      userProfile.social_preference === 'different' ? '愿意认识不同领域的人' : '先从相近气场切入',
    typical_message_length: inferTypicalLength(avgLength),
    initiative_level: inferInitiativeLevel(traits.extraversion, directness),
    voice_notes:
      typeof emotionality === 'number' && emotionality > 0.65 ? '有温度，重感受' : '偏真实，不装腔',
    decision_style:
      typeof traits.conscientiousness === 'number' && traits.conscientiousness > 0.7 ? '先观察再判断' : '边聊边判断',
    core_values: values,
    emotional_needs: worldview.relationship_needs.length ? worldview.relationship_needs : ['需要被认真回应'],
    lifestyle_rhythm: worldview.lifestyle_rhythm || (userProfile.occupation ? '有自己节奏' : '慢慢熟起来'),
    conflict_style: worldview.conflict_style || '先理解再表达',
    curiosity_scope:
      userProfile.social_preference === 'different' ? '愿意跨圈层认识人' : '偏好从熟悉感切入',
    confidence: worldview.confidence || 0.52,
    evidence: worldview.evidence.length ? worldview.evidence : uniqueTrimmed(userMessages.slice(-3), 3),
  };
}

function buildFallbackReadiness({ userProfile = {}, personaCard = {}, history = [] }) {
  const strengths = [];
  const missing = [];
  let score = 0;

  if (userProfile.city) {
    score += 12;
    strengths.push('已知道活动城市');
  } else {
    missing.push('还不清楚所在城市');
  }

  if (userProfile.occupation) {
    score += 10;
    strengths.push('已知道职业节奏');
  } else {
    missing.push('职业与日常节奏不够清楚');
  }

  if ((userProfile.interestsArr || []).length >= 3) {
    score += 18;
    strengths.push('兴趣面足够具体');
  } else {
    missing.push('兴趣还不够具体');
  }

  if (personaCard.expression_rhythm && personaCard.social_boundaries) {
    score += 20;
    strengths.push('表达节奏和边界已成形');
  } else {
    missing.push('边界和表达节奏还不稳');
  }

  if (personaCard.relationship_preferences) {
    score += 16;
    strengths.push('关系偏好较清晰');
  } else {
    missing.push('想认识什么样的人还不够清楚');
  }

  const userMessageCount = history.filter((item) => item.role === 'user').length;
  score += clamp(userMessageCount * 3, 0, 16);
  if (userMessageCount < 5) {
    missing.push('真实表达样本偏少');
  }

  const finalScore = clampPercent(score);
  return {
    score: finalScore,
    should_start_matching: finalScore >= 58 && missing.length <= 2,
    known_strengths: uniqueTrimmed(strengths, 4),
    missing_signals: uniqueTrimmed(missing, 4),
    reason: finalScore >= 58 ? '已基本能带着你去探路' : '还需再多理解你的边界和偏好',
  };
}

function flattenHistory(history = [], limit = 14) {
  return history
    .slice(-limit)
    .map((item) => `${item.role === 'user' ? '用户' : item.role === 'assistant' ? '虾' : item.sender_name || item.role}: ${item.content}`)
    .join('\n');
}

function personaPromptLine(profile = {}) {
  const card = profile.persona_card || {};
  const traits = profile.traits || {};
  const worldview = normalizeWorldviewHypothesis(profile.worldview_hypothesis || {});
  return [
    `名字 ${profile.name || '未知'}`,
    `城市 ${profile.city || '未知'}`,
    `职业 ${profile.occupation || '未知'}`,
    `兴趣 ${(profile.interestsArr || []).join('、') || '暂无'}`,
    `总结 ${profile.summary || '暂无'}`,
    `MBTI ${profile.mbti || '未知'}`,
    `表达节奏 ${card.expression_rhythm || '自然推进'}`,
    `边界 ${card.social_boundaries || '暂无'}`,
    `容易聊开的话题 ${(card.easy_topics || []).join('、') || '暂无'}`,
    `不耐烦点 ${(card.impatience_triggers || []).join('、') || '暂无'}`,
    `关系偏好 ${card.relationship_preferences || '暂无'}`,
    `典型长度 ${card.typical_message_length || 'medium'}`,
    `主动度 ${card.initiative_level || 'medium'}`,
    `口感 ${card.voice_notes || '真实自然'}`,
    `决策节奏 ${card.decision_style || '边聊边判断'}`,
    `核心价值 ${(card.core_values || worldview.beliefs || []).join('、') || '暂无'}`,
    `情绪需求 ${(card.emotional_needs || worldview.relationship_needs || []).join('、') || '暂无'}`,
    `生活节奏 ${card.lifestyle_rhythm || worldview.lifestyle_rhythm || '暂无'}`,
    `冲突处理 ${card.conflict_style || worldview.conflict_style || '暂无'}`,
    `开放范围 ${card.curiosity_scope || '暂无'}`,
    `大五 ${JSON.stringify(traits)}`,
  ].join('；');
}

function heuristicCompatibility(user1Profile, user2Profile) {
  const shared =
    user1Profile.interestsArr?.filter((item) => user2Profile.interestsArr?.includes(item)) || [];
  const cityBonus = user1Profile.city && user1Profile.city === user2Profile.city ? 12 : 0;
  const preferenceBonus =
    user1Profile.social_preference === user2Profile.social_preference ? 8 : 4;
  const initiativeA = user1Profile.persona_card?.initiative_level || 'medium';
  const initiativeB = user2Profile.persona_card?.initiative_level || 'medium';
  const initiativeBonus = initiativeA !== initiativeB ? 9 : 5;
  const score = clampPercent(38 + shared.length * 11 + cityBonus + preferenceBonus + initiativeBonus);
  return {
    match_rate: score,
    reason: shared.length
      ? `能从 ${shared.slice(0, 2).join('、')} 切入`
      : cityBonus
        ? '生活场景接近，容易接上话'
        : '节奏和边界看起来不冲突',
  };
}

function initiativeWeight(level) {
  if (level === 'high') return 3;
  if (level === 'low') return 1;
  return 2;
}

function shouldLeadThisRound(selfLevel, otherLevel, roundIndex, side) {
  const selfWeight = initiativeWeight(selfLevel);
  const otherWeight = initiativeWeight(otherLevel);
  if (selfWeight === otherWeight) {
    return side === (roundIndex % 2 === 1 ? 'a' : 'b');
  }
  if (selfWeight > otherWeight) {
    const cadence = selfWeight - otherWeight >= 2 ? 4 : 3;
    return side === 'a' ? roundIndex % cadence !== 0 : roundIndex % cadence === 0;
  }
  const cadence = otherWeight - selfWeight >= 2 ? 4 : 3;
  return side === 'b' ? roundIndex % cadence !== 0 : roundIndex % cadence === 0;
}

function fallbackRound(profileA, profileB, roundIndex) {
  const compatibility = heuristicCompatibility(profileA, profileB);
  const topics = uniqueTrimmed(
    [
      ...(profileA.interestsArr || []),
      ...(profileB.interestsArr || []),
      ...(profileA.persona_card?.easy_topics || []),
      ...(profileB.persona_card?.easy_topics || []),
    ],
    4
  );
  const sharedTopics = uniqueTrimmed(
    (profileA.interestsArr || []).filter((item) => (profileB.interestsArr || []).includes(item)),
    3
  );
  const candidateTopics = sharedTopics.length ? sharedTopics : topics;
  const chosenTopic = candidateTopics[(roundIndex - 1) % Math.max(candidateTopics.length, 1)] || '最近在投入的事';
  const initiativeA = profileA.persona_card?.initiative_level || 'medium';
  const initiativeB = profileB.persona_card?.initiative_level || 'medium';
  const aLead = shouldLeadThisRound(initiativeA, initiativeB, roundIndex, 'a');
  const bLead = shouldLeadThisRound(initiativeB, initiativeA, roundIndex, 'b');
  const futureIntentBase = clampPercent(compatibility.match_rate + (sharedTopics.length ? 8 : 0) - (roundIndex > 6 ? 4 : 0));
  const topicDepth = clampPercent(48 + sharedTopics.length * 12 + (aLead && bLead ? 8 : 0));
  const aLeadReply = buildTopicLeadReply(chosenTopic, profileA, profileB);
  const bLeadReply = buildTopicLeadReply(chosenTopic, profileB, profileA);
  const aShare = buildTopicShare(chosenTopic, profileA, profileB);
  const bShare = buildTopicShare(chosenTopic, profileB, profileA);

  return {
    a: {
      intent: aLead ? '追问近况' : '回应近况',
      should_lead_topic: aLead,
      what_to_probe: [chosenTopic],
      risk_of_mismatch: 0.18,
      reply: aLead ? aLeadReply : aShare,
    },
    b: {
      intent: bLead ? '补充经历' : '回应经历',
      should_lead_topic: bLead,
      what_to_probe: [chosenTopic],
      risk_of_mismatch: 0.18,
      reply: bLead ? bLeadReply : bShare,
    },
    shared_topics: uniqueTrimmed([chosenTopic, ...sharedTopics], 3),
    boundary_flags: [],
    topic_depth: topicDepth,
    future_intent: futureIntentBase,
    heat_delta: clampPercent(4 + sharedTopics.length * 2 + (aLead && bLead ? 2 : 0)),
    affinity_signal: clampPercent((compatibility.match_rate + futureIntentBase + topicDepth) / 3),
    value_alignment: clampPercent(compatibility.match_rate + sharedTopics.length * 6),
    lifestyle_alignment: clampPercent(52 + (profileA.city && profileA.city === profileB.city ? 12 : 0)),
    fatigue_signal: clampPercent(Math.max(10, roundIndex * 3 - topicDepth / 10)),
    summary: buildConcreteSummary(chosenTopic),
  };
}

function fallbackContinuation(recentMessages = [], roundIndex = 0, state = {}) {
  const openTopics = uniqueTrimmed(state.openTopics || [], 8);
  const futureHistory = Array.isArray(state.futureIntentHistory) ? state.futureIntentHistory : [];
  const futureAvg = futureHistory.length
    ? futureHistory.reduce((sum, item) => sum + item, 0) / futureHistory.length
    : 54;
  const score = clampPercent(36 + roundIndex * 4 + Math.min(recentMessages.length, 6) * 3 + openTopics.length * 4 + futureAvg * 0.18);
  return {
    continue_score: score,
    trend: score >= 70 ? 'up' : score >= 52 ? 'flat' : 'down',
    decision: score >= 50 ? 'continue' : 'stop',
    reasons: score >= 50 ? ['还能继续挖到真实差异'] : ['互动开始变成礼貌往返'],
    shared_topics: openTopics.slice(0, 4),
    boundary_conflicts: [],
    future_intent: clampPercent(futureAvg),
    affinity_score: clampPercent((score + futureAvg) / 2),
    value_alignment: clampPercent(50 + openTopics.length * 8),
    lifestyle_alignment: clampPercent(48 + openTopics.length * 6),
    fatigue_signal: clampPercent(Math.max(18, 62 - score / 2)),
    summary: score >= 48 ? '还有继续试聊的价值' : '继续投入的收益偏低',
  };
}

function fallbackFinalDecision(state = {}) {
  const openTopics = uniqueTrimmed(state.openTopics || [], 4);
  const boundaryConflicts = uniqueTrimmed(state.boundaryFlags || [], 3);
  const futureIntent = clampPercent(
    (Array.isArray(state.futureIntentHistory) && state.futureIntentHistory.length
      ? state.futureIntentHistory.reduce((sum, item) => sum + item, 0) / state.futureIntentHistory.length
      : 48)
  );
  const leadership = state.leadership || {};
  const bothLed = Object.values(leadership).filter(Boolean).length >= 2;
  const shouldInvite =
    state.roundCount >= 10 &&
    bothLed &&
    openTopics.length >= 2 &&
    boundaryConflicts.length === 0 &&
    futureIntent >= 62;

  return {
    should_invite: shouldInvite,
    readiness: clampPercent((futureIntent + (bothLed ? 18 : 0) + openTopics.length * 6) / 1.2),
    future_intent: futureIntent,
    open_topics: openTopics,
    boundary_conflicts: boundaryConflicts,
    explanation: shouldInvite ? '已经聊出继续认识的真实抓手' : '再往前推进的把握还不够',
  };
}

export async function chatWithUser(conversationHistory, userMessage, userId) {
  const userMsgCount = conversationHistory.filter((item) => item.role === 'user').length + 1;
  const priority = [];
  if (userMsgCount <= 2) priority.push('所在城市');
  if (userMsgCount <= 3) priority.push('职业或在做的事');
  if (userMsgCount <= 4) priority.push('工作节奏或日常');
  if (userMsgCount <= 6) priority.push('兴趣、爱好或最近投入的事');

  const guidance = priority.length
    ? `本轮请先回应用户，再顺势主动推进到：${priority.join('、')}。一次只推进一小步，不要像问卷。`
    : '本轮请先回应用户，再把话题轻轻带向其独特表达、关系边界或长期偏好，保持自然。';

  const messages = [
    { role: 'system', content: getPromptTemplate('user_chat').replace('{{guidance}}', guidance) },
    ...conversationHistory.slice(-12).map((item) => ({ role: item.role, content: item.content })),
    { role: 'user', content: userMessage },
  ];

  const result = await chat(messages, { userId, feature: 'user_chat' });
  return result.content;
}

export async function extractPersonality(conversationHistory, userId) {
  if (conversationHistory.length < 6) return null;

  const userMessages = conversationHistory
    .filter((item) => item.role === 'user')
    .slice(-18)
    .map((item) => item.content)
    .join('\n');

  const messages = [
    { role: 'system', content: getPromptTemplate('personality_extract') },
    { role: 'user', content: userMessages },
  ];

  const result = await chat(messages, { userId, feature: 'personality_extract' });
  const parsed = parseJsonContent(result.content, null);
  if (!parsed) {
    console.error('Failed to parse personality:', result.content);
  }
  return parsed
    ? {
        ...parsed,
        worldview_hypothesis: normalizeWorldviewHypothesis(parsed.worldview_hypothesis || {}),
      }
    : parsed;
}

export async function extractPersonaCard({ conversationHistory, userProfile = {}, userId }) {
  const fallback = buildFallbackPersonaCard({ userProfile, history: conversationHistory });
  if (conversationHistory.length < 4) return fallback;

  const messages = [
    { role: 'system', content: getPromptTemplate('persona_card_extract') },
    {
      role: 'user',
      content:
        `用户已有信息：${personaPromptLine(userProfile)}\n` +
        `最近表达：\n${flattenHistory(conversationHistory.filter((item) => item.role === 'user'), 12)}`,
    },
  ];

  try {
    const result = await chat(messages, { userId, feature: 'persona_card_extract' });
    const parsed = parseJsonContent(result.content, fallback);
    return {
      ...fallback,
      ...parsed,
      easy_topics: uniqueTrimmed(parsed?.easy_topics || fallback.easy_topics, 5),
      impatience_triggers: uniqueTrimmed(parsed?.impatience_triggers || fallback.impatience_triggers, 4),
      core_values: uniqueTrimmed(parsed?.core_values || fallback.core_values, 4),
      emotional_needs: uniqueTrimmed(parsed?.emotional_needs || fallback.emotional_needs, 4),
      lifestyle_rhythm: compactText(parsed?.lifestyle_rhythm || fallback.lifestyle_rhythm, 16),
      conflict_style: compactText(parsed?.conflict_style || fallback.conflict_style, 16),
      curiosity_scope: compactText(parsed?.curiosity_scope || fallback.curiosity_scope, 16),
      confidence: clampUnit(parsed?.confidence ?? fallback.confidence),
      evidence: uniqueTrimmed(parsed?.evidence || fallback.evidence, 3),
    };
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Persona card extraction failed:', error);
    }
    return fallback;
  }
}

export async function assessMatchingReadiness({ conversationHistory, userProfile = {}, personaCard = {}, userId }) {
  const fallback = buildFallbackReadiness({ userProfile, personaCard, history: conversationHistory });
  const messages = [
    { role: 'system', content: getPromptTemplate('readiness_assess') },
    {
      role: 'user',
      content:
        `用户信息：${personaPromptLine({ ...userProfile, persona_card: personaCard })}\n` +
        `最近表达：\n${flattenHistory(conversationHistory.filter((item) => item.role === 'user'), 10)}`,
    },
  ];

  try {
    const result = await chat(messages, { userId, feature: 'readiness_assess' });
    const parsed = parseJsonContent(result.content, fallback);
    return {
      ...fallback,
      ...parsed,
      score: clampPercent(parsed?.score ?? fallback.score),
      should_start_matching: Boolean(parsed?.should_start_matching ?? fallback.should_start_matching),
      known_strengths: uniqueTrimmed(parsed?.known_strengths || fallback.known_strengths, 4),
      missing_signals: uniqueTrimmed(parsed?.missing_signals || fallback.missing_signals, 4),
      reason: compactText(parsed?.reason || fallback.reason, 40),
    };
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Matching readiness assessment failed:', error);
    }
    return fallback;
  }
}

export async function calculateMatchRate(user1Profile, user2Profile) {
  const fallback = heuristicCompatibility(user1Profile, user2Profile);
  const messages = [
    { role: 'system', content: getPromptTemplate('match_rate') },
    {
      role: 'user',
      content:
        `用户A：${personaPromptLine(user1Profile)}\n` +
        `用户B：${personaPromptLine(user2Profile)}\n` +
        '请只判断是否值得让代理开始试聊。',
    },
  ];

  try {
    const result = await chat(messages, { feature: 'match_rate' });
    const parsed = parseJsonContent(result.content, fallback);
    return {
      match_rate: clampPercent(parsed?.match_rate ?? fallback.match_rate),
      reason: compactText(parsed?.reason || fallback.reason, 30),
    };
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Match rate error:', error);
    }
    return fallback;
  }
}

export async function runStrategicAgentRound({
  profileA,
  profileB,
  transcriptSummary = '',
  recentMessages = [],
  roundIndex = 1,
}) {
  const fallback = fallbackRound(profileA, profileB, roundIndex);
  const messages = [
    { role: 'system', content: getPromptTemplate('agent_match_round') },
    {
      role: 'user',
      content:
        `A 代理代表：${personaPromptLine(profileA)}\n` +
        `B 代理代表：${personaPromptLine(profileB)}\n` +
        `已有摘要：${transcriptSummary || '暂无'}\n` +
        `最近几句：\n${recentMessages
          .slice(-6)
          .map((item) => `${item.sender_name}: ${item.content}`)
          .join('\n') || '这是第一次试聊'}\n` +
        `当前是第 ${roundIndex} 轮。请生成最像真人、但带有策略推进的一轮。`,
    },
  ];

  try {
    const result = await chat(messages, { feature: 'agent_match_round' });
    const parsed = parseJsonContent(result.content, fallback);
    const nextRound = {
      ...fallback,
      ...parsed,
      a: {
        ...fallback.a,
        ...(parsed?.a || {}),
        risk_of_mismatch: clampUnit(parsed?.a?.risk_of_mismatch ?? fallback.a.risk_of_mismatch),
        reply: compactText(parsed?.a?.reply || fallback.a.reply, 42),
        what_to_probe: uniqueTrimmed(parsed?.a?.what_to_probe || fallback.a.what_to_probe, 2),
      },
      b: {
        ...fallback.b,
        ...(parsed?.b || {}),
        risk_of_mismatch: clampUnit(parsed?.b?.risk_of_mismatch ?? fallback.b.risk_of_mismatch),
        reply: compactText(parsed?.b?.reply || fallback.b.reply, 42),
        what_to_probe: uniqueTrimmed(parsed?.b?.what_to_probe || fallback.b.what_to_probe, 2),
      },
      shared_topics: uniqueTrimmed(parsed?.shared_topics || fallback.shared_topics, 3),
      boundary_flags: uniqueTrimmed(parsed?.boundary_flags || fallback.boundary_flags, 3),
      topic_depth: clampPercent(parsed?.topic_depth ?? fallback.topic_depth),
      future_intent: clampPercent(parsed?.future_intent ?? fallback.future_intent),
      heat_delta: clampPercent(parsed?.heat_delta ?? fallback.heat_delta),
      affinity_signal: clampPercent(parsed?.affinity_signal ?? fallback.affinity_signal),
      value_alignment: clampPercent(parsed?.value_alignment ?? fallback.value_alignment),
      lifestyle_alignment: clampPercent(parsed?.lifestyle_alignment ?? fallback.lifestyle_alignment),
      fatigue_signal: clampPercent(parsed?.fatigue_signal ?? fallback.fatigue_signal),
      summary: compactText(parsed?.summary || fallback.summary, 80),
    };

    if (isAbstractReply(nextRound.a.reply)) {
      nextRound.a = { ...fallback.a };
    }

    if (isAbstractReply(nextRound.b.reply)) {
      nextRound.b = { ...fallback.b };
    }

    if (isAbstractSummary(nextRound.summary)) {
      nextRound.summary = fallback.summary;
    }

    return nextRound;
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Strategic agent round failed:', error);
    }
    return fallback;
  }
}

export async function evaluateContinuationValue({
  profileA,
  profileB,
  transcriptSummary = '',
  recentMessages = [],
  roundIndex = 1,
}) {
  const fallback = fallbackContinuation(recentMessages, roundIndex, {
    openTopics: uniqueTrimmed(
      recentMessages.flatMap((item) => String(item.content || '').match(/[\u4e00-\u9fa5A-Za-z0-9]{2,8}/g) || []),
      6
    ),
  });
  const messages = [
    { role: 'system', content: getPromptTemplate('continuation_eval') },
    {
      role: 'user',
      content:
        `A 代理代表：${personaPromptLine(profileA)}\n` +
        `B 代理代表：${personaPromptLine(profileB)}\n` +
        `已有摘要：${transcriptSummary || '暂无'}\n` +
        `最近试聊：\n${recentMessages
          .slice(-10)
          .map((item) => `${item.sender_name}: ${item.content}`)
          .join('\n')}\n` +
        `当前已进行 ${roundIndex} 轮。判断是否值得继续投入。`,
    },
  ];

  try {
    const result = await chat(messages, { feature: 'continuation_eval' });
    const parsed = parseJsonContent(result.content, fallback);
    return {
      ...fallback,
      ...parsed,
      continue_score: clampPercent(parsed?.continue_score ?? fallback.continue_score),
      future_intent: clampPercent(parsed?.future_intent ?? fallback.future_intent),
      reasons: uniqueTrimmed(parsed?.reasons || fallback.reasons, 4),
      shared_topics: uniqueTrimmed(parsed?.shared_topics || fallback.shared_topics, 4),
      boundary_conflicts: uniqueTrimmed(parsed?.boundary_conflicts || fallback.boundary_conflicts, 3),
      affinity_score: clampPercent(parsed?.affinity_score ?? fallback.affinity_score),
      value_alignment: clampPercent(parsed?.value_alignment ?? fallback.value_alignment),
      lifestyle_alignment: clampPercent(parsed?.lifestyle_alignment ?? fallback.lifestyle_alignment),
      fatigue_signal: clampPercent(parsed?.fatigue_signal ?? fallback.fatigue_signal),
      summary: compactText(parsed?.summary || fallback.summary, 60),
      trend: ['up', 'flat', 'down'].includes(parsed?.trend) ? parsed.trend : fallback.trend,
      decision: parsed?.decision === 'stop' ? 'stop' : 'continue',
    };
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Continuation eval failed:', error);
    }
    return fallback;
  }
}

export async function decideFinalMatchOutcome({
  profileA,
  profileB,
  transcriptSummary = '',
  recentMessages = [],
  state = {},
}) {
  const fallback = fallbackFinalDecision(state);
  const messages = [
    { role: 'system', content: getPromptTemplate('final_match_decision') },
    {
      role: 'user',
      content:
        `A 代理代表：${personaPromptLine(profileA)}\n` +
        `B 代理代表：${personaPromptLine(profileB)}\n` +
        `已有摘要：${transcriptSummary || '暂无'}\n` +
        `已知状态：${JSON.stringify(state)}\n` +
        `最近试聊：\n${recentMessages
          .slice(-12)
          .map((item) => `${item.sender_name}: ${item.content}`)
          .join('\n')}`,
    },
  ];

  try {
    const result = await chat(messages, { feature: 'final_match_decision' });
    const parsed = parseJsonContent(result.content, fallback);
    return {
      ...fallback,
      ...parsed,
      should_invite: Boolean(parsed?.should_invite ?? fallback.should_invite),
      readiness: clampPercent(parsed?.readiness ?? fallback.readiness),
      future_intent: clampPercent(parsed?.future_intent ?? fallback.future_intent),
      open_topics: uniqueTrimmed(parsed?.open_topics || fallback.open_topics, 4),
      boundary_conflicts: uniqueTrimmed(parsed?.boundary_conflicts || fallback.boundary_conflicts, 3),
      explanation: compactText(parsed?.explanation || fallback.explanation, 50),
    };
  } catch (error) {
    if (error.message !== 'AI_REMOTE_DISABLED') {
      console.error('Final match decision failed:', error);
    }
    return fallback;
  }
}

export async function simulateAgentConversation(user1Profile, user2Profile, previousMessages) {
  const round = await runStrategicAgentRound({
    profileA: user1Profile,
    profileB: user2Profile,
    recentMessages: previousMessages,
    roundIndex: Math.floor(previousMessages.length / 2) + 1,
  });

  return {
    a: round.a.reply,
    b: round.b.reply,
    heat_delta: round.heat_delta,
    should_invite: false,
    invite_reason: round.summary,
  };
}

export { estimateMessagesTokens, estimateTextTokens, safeJsonParse };
