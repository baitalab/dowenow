import db from '../db.js';
import {
  calculateMatchRate,
  decideFinalMatchOutcome,
  evaluateContinuationValue,
  runStrategicAgentRound,
  safeJsonParse,
} from './ai.js';
import { getJsonSetting, setJsonSetting } from './appSettings.js';

const MATCHING_SYSTEM_SETTING_KEY = 'matching_system_config';
const MATCHING_SYSTEM_RUNTIME_KEY = 'matching_system_runtime';

export const DEFAULT_MATCHING_SYSTEM_CONFIG = {
  enabled: true,
  runner_interval_seconds: 5,
  min_shrimp_jump_seconds: 5,
  max_shrimp_jump_seconds: 30,
  readiness_threshold: 58,
  max_ai_scored_candidates: 8,
  max_active_matches_per_user: 2,
  base_users_per_cycle: 4,
  extra_users_per_10_users: 1,
  max_matches_per_cycle: 8,
  continuation_check_interval: 2,
  min_rounds_before_pass: 4,
  min_rounds_before_invite: 8,
  target_rounds_before_final: 10,
  rejected_retry_cooldown_hours: 72,
  max_jump_reject_threshold: 62,
  invite_affinity_threshold: 72,
  strategy_note:
    '虾跳前密后疏：前几轮更积极，后面按继续价值逐步放慢；达到 30 秒时会做终局判断，整体好感不足则自动 pass。',
};

const DEFAULT_RUNTIME = {
  last_run_at: '',
  last_run_reason: '',
  last_run_summary: {},
};

let schedulerTimer = null;
let schedulerBusy = false;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clampPercent(value) {
  return Math.round(clamp(Number(value) || 0, 0, 100));
}

function uniqueTrimmed(list = [], limit = 8) {
  return [...new Set((Array.isArray(list) ? list : []).map((item) => String(item || '').trim()).filter(Boolean))].slice(
    0,
    limit
  );
}

function normalizeConfig(raw = {}) {
  const merged = { ...DEFAULT_MATCHING_SYSTEM_CONFIG, ...(raw || {}) };
  const minJump = clamp(Number(merged.min_shrimp_jump_seconds) || 5, 1, 30);
  const maxJump = clamp(Number(merged.max_shrimp_jump_seconds) || 30, minJump, 30);

  return {
    enabled: Boolean(merged.enabled),
    runner_interval_seconds: clamp(Number(merged.runner_interval_seconds) || 5, 1, 30),
    min_shrimp_jump_seconds: minJump,
    max_shrimp_jump_seconds: maxJump,
    readiness_threshold: clampPercent(merged.readiness_threshold || 58),
    max_ai_scored_candidates: clamp(Number(merged.max_ai_scored_candidates) || 8, 2, 16),
    max_active_matches_per_user: clamp(Number(merged.max_active_matches_per_user) || 2, 1, 4),
    base_users_per_cycle: clamp(Number(merged.base_users_per_cycle) || 4, 1, 20),
    extra_users_per_10_users: clamp(Number(merged.extra_users_per_10_users) || 1, 0, 8),
    max_matches_per_cycle: clamp(Number(merged.max_matches_per_cycle) || 8, 1, 40),
    continuation_check_interval: clamp(Number(merged.continuation_check_interval) || 2, 1, 4),
    min_rounds_before_pass: clamp(Number(merged.min_rounds_before_pass) || 4, 2, 8),
    min_rounds_before_invite: clamp(Number(merged.min_rounds_before_invite) || 8, 4, 12),
    target_rounds_before_final: clamp(Number(merged.target_rounds_before_final) || 10, 6, 16),
    rejected_retry_cooldown_hours: clamp(Number(merged.rejected_retry_cooldown_hours) || 72, 12, 720),
    max_jump_reject_threshold: clampPercent(merged.max_jump_reject_threshold || 62),
    invite_affinity_threshold: clampPercent(merged.invite_affinity_threshold || 72),
    strategy_note: String(merged.strategy_note || DEFAULT_MATCHING_SYSTEM_CONFIG.strategy_note).trim(),
  };
}

export function getMatchingSystemConfig() {
  return normalizeConfig(getJsonSetting(MATCHING_SYSTEM_SETTING_KEY, DEFAULT_MATCHING_SYSTEM_CONFIG));
}

function setMatchingSystemRuntime(patch = {}) {
  const runtime = {
    ...DEFAULT_RUNTIME,
    ...getJsonSetting(MATCHING_SYSTEM_RUNTIME_KEY, DEFAULT_RUNTIME),
    ...(patch || {}),
  };
  setJsonSetting(MATCHING_SYSTEM_RUNTIME_KEY, runtime);
  return runtime;
}

export function getMatchingSystemRuntime() {
  return {
    ...DEFAULT_RUNTIME,
    ...getJsonSetting(MATCHING_SYSTEM_RUNTIME_KEY, DEFAULT_RUNTIME),
  };
}

export function updateMatchingSystemConfig(patch = {}) {
  const next = normalizeConfig({
    ...getMatchingSystemConfig(),
    ...(patch || {}),
  });
  setJsonSetting(MATCHING_SYSTEM_SETTING_KEY, next);
  refreshMatchingScheduler();
  return next;
}

export async function setMatchingSystemEnabled(enabled, reason = 'admin_toggle') {
  const next = updateMatchingSystemConfig({ enabled: Boolean(enabled) });
  setMatchingSystemRuntime({
    last_run_reason: reason,
    last_run_at: new Date().toISOString(),
  });

  if (next.enabled) {
    await runMatchingHeartbeat({ reason: 'system_resumed', forceAllActive: true, targetAllEligible: true });
  }

  return next;
}

function defaultStrategyState(match) {
  return {
    leadership: {
      [match.user1_id]: false,
      [match.user2_id]: false,
    },
    openTopics: [],
    boundaryFlags: [],
    futureIntentHistory: [],
    continuationHistory: [],
    stopSignals: [],
    affinityHistory: [],
    valueAlignmentHistory: [],
    lifestyleAlignmentHistory: [],
    fatigueHistory: [],
  };
}

function parseStrategyState(match) {
  return {
    ...defaultStrategyState(match),
    ...safeJsonParse(match.strategy_state, defaultStrategyState(match)),
  };
}

function parseDecisionState(match) {
  return safeJsonParse(match.decision_state, {});
}

function clampJumpSeconds(value, config) {
  return clamp(Math.round(Number(value) || config.min_shrimp_jump_seconds), config.min_shrimp_jump_seconds, config.max_shrimp_jump_seconds);
}

function getUsersPerCycle(config, readyUsers) {
  return clamp(
    config.base_users_per_cycle + Math.floor(readyUsers / 10) * config.extra_users_per_10_users,
    1,
    config.max_matches_per_cycle
  );
}

function getMatch(matchId) {
  return db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
}

function isMatchMember(match, userId) {
  return Boolean(match && (match.user1_id === userId || match.user2_id === userId));
}

function getRecentAgentMessages(matchId, limit = 12) {
  return db
    .prepare(
      `SELECT ac.id, ac.content, ac.created_at, u.name as sender_name
       FROM agent_conversations ac
       JOIN users u ON u.id = ac.sender_user_id
       WHERE ac.match_id = ?
       ORDER BY ac.created_at ASC, ac.id ASC`
    )
    .all(matchId)
    .slice(-limit);
}

export function getAgentTranscript(matchId) {
  return db
    .prepare(
      `SELECT ac.id, ac.content, ac.created_at, u.name as sender_name
       FROM agent_conversations ac
       JOIN users u ON u.id = ac.sender_user_id
       WHERE ac.match_id = ?
       ORDER BY ac.created_at ASC, ac.id ASC`
    )
    .all(matchId);
}

function isAfterCooldown(timestamp, cooldownMs) {
  if (!timestamp) return true;
  const diff = Date.now() - new Date(timestamp).getTime();
  return !Number.isFinite(diff) || diff >= cooldownMs;
}

function getUserProfile(userId) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const agent = db.prepare('SELECT * FROM ai_agents WHERE user_id = ?').get(userId);
  if (!user || !agent) return null;

  const interests = safeJsonParse(user.interests, []);
  const traits = safeJsonParse(agent.personality_traits, {});
  const communicationStyle = safeJsonParse(agent.communication_style, {});

  return {
    id: user.id,
    name: user.name,
    bio: user.bio,
    city: user.city || '',
    occupation: user.occupation || '',
    gender: user.gender || '',
    interests: interests.join(', '),
    interestsArr: interests,
    traits,
    worldview_hypothesis: safeJsonParse(agent.relational_profile, {}),
    mbti: traits.mbti || '',
    communication_style: communicationStyle,
    social_preference: user.social_preference,
    summary: traits.summary || user.bio || '',
    learning_progress: agent.learning_progress,
    allow_matching: Boolean(user.allow_matching),
    persona_card: safeJsonParse(agent.persona_card, {}),
    matching_readiness: safeJsonParse(agent.matching_readiness, {}),
    connection_limit: Number(user.connection_limit || 5),
  };
}

function normalizeReadiness(profile, config = getMatchingSystemConfig()) {
  const readiness = profile.matching_readiness || {};
  if (typeof readiness.score === 'number') {
    return readiness;
  }

  const inferredScore = clampPercent(
    (profile.learning_progress || 0) * 0.65 +
      Math.min((profile.interestsArr || []).length, 4) * 6 +
      (profile.city ? 8 : 0) +
      (profile.occupation ? 8 : 0) +
      (profile.persona_card?.relationship_preferences ? 8 : 0)
  );

  return {
    score: inferredScore,
    should_start_matching:
      inferredScore >= config.readiness_threshold &&
      (((profile.interestsArr || []).length >= 2) || Boolean(profile.city) || Boolean(profile.occupation)),
    reason: inferredScore >= config.readiness_threshold ? '已有足够线索开始试聊' : '还需要更多稳定线索',
    known_strengths: [],
    missing_signals: [],
  };
}

function getUserLiveLoad(userId) {
  const row = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'chatting' THEN 1 ELSE 0 END) as chatting_count,
         SUM(CASE WHEN status = 'invited' THEN 1 ELSE 0 END) as invited_count,
         SUM(CASE WHEN status = 'connected' THEN 1 ELSE 0 END) as connected_count,
         COUNT(*) as total_count
       FROM matches
       WHERE (user1_id = ? OR user2_id = ?)
         AND status != 'rejected'`
    )
    .get(userId, userId);

  const latest = db
    .prepare(
      `SELECT COALESCE(last_state_change_at, created_at) as last_change
       FROM matches
       WHERE (user1_id = ? OR user2_id = ?)
         AND status != 'rejected'
       ORDER BY datetime(COALESCE(last_state_change_at, created_at)) DESC, id DESC
       LIMIT 1`
    )
    .get(userId, userId);

  return {
    chatting: row?.chatting_count || 0,
    invited: row?.invited_count || 0,
    connected: row?.connected_count || 0,
    total: row?.total_count || 0,
    lastChangeAt: latest?.last_change || '',
  };
}

function getLastRejectedAt(userA, userB) {
  const [user1Id, user2Id] = userA < userB ? [userA, userB] : [userB, userA];
  return db
    .prepare(
      `SELECT created_at
       FROM matches
       WHERE user1_id = ? AND user2_id = ? AND status = 'rejected'
       ORDER BY created_at DESC, id DESC
       LIMIT 1`
    )
    .get(user1Id, user2Id)?.created_at;
}

function hasExistingOpenPair(userA, userB) {
  const [user1Id, user2Id] = userA < userB ? [userA, userB] : [userB, userA];
  const row = db
    .prepare(
      `SELECT id
       FROM matches
       WHERE user1_id = ? AND user2_id = ? AND status != 'rejected'
       LIMIT 1`
    )
    .get(user1Id, user2Id);
  return Boolean(row);
}

function scoreCandidateForDiscovery(myProfile, candidateProfile, config) {
  const sharedInterests = myProfile.interestsArr.filter((item) => candidateProfile.interestsArr.includes(item));
  const cityBonus = myProfile.city && candidateProfile.city && myProfile.city === candidateProfile.city ? 16 : 0;
  const preferenceBonus =
    myProfile.social_preference === candidateProfile.social_preference
      ? 8
      : myProfile.social_preference === 'different' || candidateProfile.social_preference === 'different'
        ? 6
        : 0;
  const initiativeA = myProfile.persona_card?.initiative_level || 'medium';
  const initiativeB = candidateProfile.persona_card?.initiative_level || 'medium';
  const initiativeBonus = initiativeA !== initiativeB ? 10 : 5;
  const topicOverlap = uniqueTrimmed(
    [
      ...(myProfile.persona_card?.easy_topics || []),
      ...(candidateProfile.persona_card?.easy_topics || []),
    ],
    8
  ).filter((topic) => (myProfile.persona_card?.easy_topics || []).includes(topic) && (candidateProfile.persona_card?.easy_topics || []).includes(topic));
  const worldviewA = uniqueTrimmed([
    ...(myProfile.persona_card?.core_values || []),
    ...(myProfile.worldview_hypothesis?.beliefs || []),
  ], 6);
  const worldviewB = uniqueTrimmed([
    ...(candidateProfile.persona_card?.core_values || []),
    ...(candidateProfile.worldview_hypothesis?.beliefs || []),
  ], 6);
  const worldviewShared = worldviewA.filter((item) => worldviewB.includes(item));
  const worldviewBonus = Math.min(worldviewShared.length, 2) * 10;
  const score = clampPercent(
    30 +
      sharedInterests.length * 12 +
      cityBonus +
      preferenceBonus +
      initiativeBonus +
      Math.min(topicOverlap.length, 3) * 6 +
      worldviewBonus
  );
  const reason = sharedInterests.length
    ? `能从 ${sharedInterests.slice(0, 2).join('、')} 试探深入`
    : worldviewShared.length
      ? `三观线索在 ${worldviewShared.slice(0, 2).join('、')} 上较接近`
      : cityBonus
        ? '生活场景接近，容易产生真实连接'
        : '边界与交流节奏暂时不冲突';

  const myLoad = getUserLiveLoad(myProfile.id);
  const candidateLoad = getUserLiveLoad(candidateProfile.id);
  const hungerBonus =
    (myLoad.total === 0 ? 16 : 0) +
    (candidateLoad.total === 0 ? 18 : 0) +
    (myLoad.chatting === 0 ? 8 : 0) +
    (candidateLoad.chatting === 0 ? 10 : 0);

  return {
    score: clampPercent(score + hungerBonus - Math.max(myLoad.total + candidateLoad.total - config.max_active_matches_per_user, 0) * 5),
    reason,
  };
}

function getLoadPenalty(config) {
  const activeChatting = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'chatting'").get().c;
  const readyUsers = db
    .prepare(
      `SELECT COUNT(*) as c
       FROM users u
       JOIN ai_agents a ON a.user_id = u.id
       WHERE COALESCE(u.allow_matching, 1) = 1`
    )
    .get().c;

  return clamp(Math.floor(activeChatting / Math.max(readyUsers || 1, 4)) + Math.floor(readyUsers / 12), 0, 4);
}

function mergeRoundIntoStrategyState(match, strategyState, roundResult, continuationResult, affinityScore) {
  return {
    ...strategyState,
    leadership: {
      ...strategyState.leadership,
      [match.user1_id]: Boolean(strategyState.leadership?.[match.user1_id] || roundResult.a?.should_lead_topic),
      [match.user2_id]: Boolean(strategyState.leadership?.[match.user2_id] || roundResult.b?.should_lead_topic),
    },
    openTopics: uniqueTrimmed(
      [
        ...(strategyState.openTopics || []),
        ...(roundResult.shared_topics || []),
        ...(roundResult.a?.what_to_probe || []),
        ...(roundResult.b?.what_to_probe || []),
        ...(continuationResult?.shared_topics || []),
      ],
      8
    ),
    boundaryFlags: uniqueTrimmed(
      [
        ...(strategyState.boundaryFlags || []),
        ...(roundResult.boundary_flags || []),
        ...(continuationResult?.boundary_conflicts || []),
        roundResult.a?.risk_of_mismatch >= 0.76 ? 'A 侧感到别扭' : '',
        roundResult.b?.risk_of_mismatch >= 0.76 ? 'B 侧感到别扭' : '',
      ],
      6
    ),
    futureIntentHistory: [...(strategyState.futureIntentHistory || []), roundResult.future_intent].slice(-6),
    continuationHistory: continuationResult
      ? [
          ...(strategyState.continuationHistory || []),
          {
            round: match.round_count,
            score: continuationResult.continue_score,
            trend: continuationResult.trend,
            decision: continuationResult.decision,
            summary: continuationResult.summary,
          },
        ].slice(-4)
      : [...(strategyState.continuationHistory || [])],
    stopSignals: uniqueTrimmed(
      [
        ...(strategyState.stopSignals || []),
        continuationResult?.decision === 'stop' ? continuationResult.summary : '',
      ],
      5
    ),
    affinityHistory: [...(strategyState.affinityHistory || []), affinityScore].slice(-6),
    valueAlignmentHistory: [...(strategyState.valueAlignmentHistory || []), roundResult.value_alignment || continuationResult?.value_alignment || 0].slice(-6),
    lifestyleAlignmentHistory: [...(strategyState.lifestyleAlignmentHistory || []), roundResult.lifestyle_alignment || continuationResult?.lifestyle_alignment || 0].slice(-6),
    fatigueHistory: [...(strategyState.fatigueHistory || []), roundResult.fatigue_signal || continuationResult?.fatigue_signal || 0].slice(-6),
  };
}

function computeAffinityScore(currentMatch, roundResult, continuationResult, strategyState) {
  const affinityInputs = [
    roundResult.affinity_signal,
    continuationResult?.affinity_score,
    roundResult.future_intent,
    currentMatch.heat,
    currentMatch.continue_score,
  ].filter((item) => typeof item === 'number');
  const base = affinityInputs.length
    ? affinityInputs.reduce((sum, item) => sum + item, 0) / affinityInputs.length
    : currentMatch.match_rate || 0;
  const openTopicBonus = Math.min((strategyState.openTopics || []).length, 4) * 3;
  const boundaryPenalty = Math.min((strategyState.boundaryFlags || []).length, 4) * 8;

  return clampPercent(base + openTopicBonus - boundaryPenalty);
}

function calculateShrimpJumpSeconds({
  currentMatch,
  roundResult,
  continuationResult,
  strategyState,
  config,
}) {
  const loadPenalty = getLoadPenalty(config);
  const earlyRamp = currentMatch.round_count <= 3 ? 0 : currentMatch.round_count <= 6 ? 4 : 8;
  const affinity = continuationResult?.affinity_score ?? roundResult.affinity_signal ?? currentMatch.affinity_score ?? currentMatch.match_rate;
  const trendPenalty =
    continuationResult?.trend === 'up' ? -3 : continuationResult?.trend === 'down' ? 5 : 1;
  const fatiguePenalty = Math.round((continuationResult?.fatigue_signal ?? roundResult.fatigue_signal ?? currentMatch.fatigue_score ?? 20) / 20);
  const boundaryPenalty = Math.min((strategyState.boundaryFlags || []).length * 3, 8);
  const qualityPenalty = Math.round((70 - affinity) / 5);

  return clampJumpSeconds(
    config.min_shrimp_jump_seconds + earlyRamp + trendPenalty + fatiguePenalty + boundaryPenalty + qualityPenalty + loadPenalty,
    config
  );
}

function shouldStopEarly(strategyState, continuationResult, currentMatch, config) {
  if (!continuationResult) return false;
  const history = [...(strategyState.continuationHistory || []), continuationResult];
  const latestTwo = history.slice(-2);

  if (
    currentMatch.round_count >= config.min_rounds_before_pass &&
    continuationResult.decision === 'stop' &&
    continuationResult.continue_score <= 34
  ) {
    return true;
  }

  return (
    currentMatch.round_count >= config.min_rounds_before_pass &&
    latestTwo.length === 2 &&
    latestTwo.every((item) => item.decision === 'stop' || item.trend === 'down')
  );
}

function getFormattedOtherUser(match, otherId) {
  const otherUser = db
    .prepare('SELECT id, name, bio, interests, city, occupation, gender, public_id, avatar_id FROM users WHERE id = ?')
    .get(otherId);
  const otherAgent = db.prepare('SELECT personality_traits, relational_profile FROM ai_agents WHERE user_id = ?').get(otherId);
  if (!otherUser) return null;

  const otherInterests = safeJsonParse(otherUser.interests, []);
  const otherTraits = otherAgent ? safeJsonParse(otherAgent.personality_traits, {}) : {};
  const worldview = otherAgent ? safeJsonParse(otherAgent.relational_profile, {}) : {};

  return {
    _id: otherUser.id.toString(),
    name: otherUser.name,
    publicId: otherUser.public_id || '',
    avatarId: otherUser.avatar_id || '',
    city: otherUser.city || '',
    occupation: otherUser.occupation || '',
    gender: otherUser.gender || '',
    mbti: otherTraits.mbti || '',
    summary: otherTraits.summary || '',
    worldview,
    profile: {
      bio: otherUser.bio,
      interests: otherInterests,
      city: otherUser.city || '',
      occupation: otherUser.occupation || '',
      gender: otherUser.gender || '',
    },
  };
}

export function formatMatch(match, userId) {
  if (!isMatchMember(match, userId)) return null;

  const otherId = match.user1_id === userId ? match.user2_id : match.user1_id;
  const otherUser = getFormattedOtherUser(match, otherId);
  if (!otherUser) return null;

  const isUser1 = match.user1_id === userId;
  const note = isUser1 ? match.user1_note || '' : match.user2_note || '';
  const myAccepted = Boolean(isUser1 ? match.user1_accepted : match.user2_accepted);
  const theirAccepted = Boolean(isUser1 ? match.user2_accepted : match.user1_accepted);
  const transcriptCount = db.prepare('SELECT COUNT(*) as c FROM agent_conversations WHERE match_id = ?').get(match.id).c;
  const lastMessage = db
    .prepare(
      `SELECT dm.content, dm.created_at, dm.sender_user_id, u.name as sender_name
       FROM direct_messages dm
       JOIN users u ON u.id = dm.sender_user_id
       WHERE dm.match_id = ?
       ORDER BY dm.created_at DESC, dm.id DESC
       LIMIT 1`
    )
    .get(match.id);
  const strategyState = parseStrategyState(match);
  const decisionState = parseDecisionState(match);

  return {
    _id: match.id.toString(),
    matchId: match.id.toString(),
    user1Id: match.user1_id,
    user2Id: match.user2_id,
    selfIsUser1: isUser1,
    matchRate: match.match_rate,
    note,
    reason: match.match_reason || decisionState.explanation || '',
    heat: match.heat,
    affinityScore: match.affinity_score || 0,
    valueAlignment: match.value_alignment || 0,
    lifestyleAlignment: match.lifestyle_alignment || 0,
    boundaryRisk: match.boundary_risk || 0,
    fatigueScore: match.fatigue_score || 0,
    shrimpJumpSeconds: match.shrimp_jump_seconds || 0,
    nextHeartbeatAt: match.next_heartbeat_at || '',
    heartbeatReason: match.last_heartbeat_reason || '',
    status: match.status,
    myAccepted,
    theirAccepted,
    canRevealAgentConversation: match.status === 'connected' || match.status === 'invited',
    agentTranscriptCount: transcriptCount,
    roundCount: match.round_count || 0,
    continueScore: match.continue_score || 0,
    openTopics: strategyState.openTopics || [],
    decisionState,
    otherUser,
    lastMessage,
    createdAt: match.created_at,
  };
}

function getEligibleUsers(config) {
  const ids = db
    .prepare(
      `SELECT u.id
       FROM users u
       JOIN ai_agents a ON a.user_id = u.id
       WHERE COALESCE(u.allow_matching, 1) = 1`
    )
    .all()
    .map((row) => row.id);

  return ids
    .map((userId) => {
      const profile = getUserProfile(userId);
      if (!profile) return null;
      const readiness = normalizeReadiness(profile, config);
      const load = getUserLiveLoad(userId);
      const waitMinutes = load.lastChangeAt
        ? Math.max(0, Math.floor((Date.now() - new Date(load.lastChangeAt).getTime()) / (1000 * 60)))
        : 999;
      return {
        userId,
        profile,
        readiness,
        load,
        waitMinutes,
      };
    })
    .filter(Boolean)
    .filter(({ userId, readiness, load, profile }) => {
      const userRow = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(userId);
      return (
        !userRow?.is_admin &&
        readiness.should_start_matching &&
        readiness.score >= config.readiness_threshold &&
        profile.allow_matching &&
        load.chatting < config.max_active_matches_per_user
      );
    });
}

async function maybeCreateNewMatchesForUser(myProfile, config) {
  const myLoad = getUserLiveLoad(myProfile.id);
  if (myLoad.chatting >= config.max_active_matches_per_user) return 0;

  const rejectedCooldownMs = config.rejected_retry_cooldown_hours * 60 * 60 * 1000;
  const eligibleUsers = getEligibleUsers(config)
    .filter(({ userId, profile, load }) => userId !== myProfile.id && load.chatting < config.max_active_matches_per_user && !hasExistingOpenPair(myProfile.id, userId))
    .filter(({ userId }) => isAfterCooldown(getLastRejectedAt(myProfile.id, userId), rejectedCooldownMs));

  const rankedDiscovery = eligibleUsers
    .map(({ profile: candidateProfile, load }) => ({
      candidateProfile,
      load,
      discoveryScore: scoreCandidateForDiscovery(myProfile, candidateProfile, config),
    }))
    .filter((item) => item.discoveryScore.score >= 48)
    .sort((a, b) => {
      const aLoadScore = (a.load.total === 0 ? 18 : 0) + (a.load.chatting === 0 ? 8 : 0);
      const bLoadScore = (b.load.total === 0 ? 18 : 0) + (b.load.chatting === 0 ? 8 : 0);
      return (b.discoveryScore.score + bLoadScore) - (a.discoveryScore.score + aLoadScore);
    })
    .slice(0, config.max_ai_scored_candidates);

  const ranked = [];
  for (const { candidateProfile, discoveryScore } of rankedDiscovery) {
    const aiScore = await calculateMatchRate(myProfile, candidateProfile);
    ranked.push({
      candidateProfile,
      score: clampPercent((discoveryScore.score * 0.7) + (aiScore.match_rate * 0.3)),
      reason: aiScore.reason || discoveryScore.reason,
    });
  }

  const maxNewForUser = Math.max(0, config.max_active_matches_per_user - myLoad.chatting);
  let created = 0;

  ranked
    .sort((a, b) => b.score - a.score)
    .slice(0, maxNewForUser)
    .forEach(({ candidateProfile, score, reason }) => {
      if (hasExistingOpenPair(myProfile.id, candidateProfile.id)) return;
      const [user1Id, user2Id] = myProfile.id < candidateProfile.id ? [myProfile.id, candidateProfile.id] : [candidateProfile.id, myProfile.id];
      const nowIso = new Date().toISOString();
      const result = db.prepare(
        `INSERT OR IGNORE INTO matches
         (user1_id, user2_id, match_rate, match_reason, heat, status, strategy_state, decision_state, conversation_summary, round_count, continue_score, affinity_score, shrimp_jump_seconds, next_heartbeat_at, last_processed_at, last_heartbeat_reason, last_state_change_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        user1Id,
        user2Id,
        score,
        reason,
        clampPercent(score * 0.58),
        'chatting',
        JSON.stringify(defaultStrategyState({ user1_id: user1Id, user2_id: user2Id })),
        '{}',
        '',
        0,
        0,
        score,
        config.min_shrimp_jump_seconds,
        nowIso,
        null,
        '新建配对，先用最短虾跳试探',
        nowIso
      );

      if (result.changes > 0) {
        created += 1;
      }
    });

  if (created > 0) {
    db.prepare('UPDATE ai_agents SET matching_triggered_at = ? WHERE user_id = ?').run(new Date().toISOString(), myProfile.id);
  }

  return created;
}

async function processMatch(match, config, { force = false } = {}) {
  let currentMatch = { ...match };
  if (currentMatch.status !== 'chatting') return currentMatch;
  if (!force && currentMatch.next_heartbeat_at && new Date(currentMatch.next_heartbeat_at).getTime() > Date.now()) {
    return currentMatch;
  }

  currentMatch = getMatch(currentMatch.id);
  if (!currentMatch || currentMatch.status !== 'chatting') return currentMatch;

  db.prepare('UPDATE matches SET last_processed_at = ? WHERE id = ?').run(new Date().toISOString(), currentMatch.id);

  const profileA = getUserProfile(currentMatch.user1_id);
  const profileB = getUserProfile(currentMatch.user2_id);
  if (!profileA || !profileB) return currentMatch;

  const roundIndex = (currentMatch.round_count || 0) + 1;
  const recentMessages = getRecentAgentMessages(currentMatch.id, 12);
  const round = await runStrategicAgentRound({
    profileA,
    profileB,
    transcriptSummary: currentMatch.conversation_summary || '',
    recentMessages,
    roundIndex,
  });

  db.prepare('INSERT INTO agent_conversations (match_id, sender_user_id, content) VALUES (?, ?, ?)').run(
    currentMatch.id,
    currentMatch.user1_id,
    round.a.reply
  );
  db.prepare('INSERT INTO agent_conversations (match_id, sender_user_id, content) VALUES (?, ?, ?)').run(
    currentMatch.id,
    currentMatch.user2_id,
    round.b.reply
  );

  currentMatch.round_count = roundIndex;
  currentMatch.heat = clampPercent((currentMatch.heat || 0) + Math.max(3, round.heat_delta || 0));
  const summary = uniqueTrimmed([currentMatch.conversation_summary || '', round.summary], 2).join(' / ').slice(0, 220);

  let continuation = null;
  if (roundIndex % config.continuation_check_interval === 0) {
    continuation = await evaluateContinuationValue({
      profileA,
      profileB,
      transcriptSummary: summary,
      recentMessages: getRecentAgentMessages(currentMatch.id, 12),
      roundIndex,
    });
    currentMatch.continue_score = continuation.continue_score;
  }

  let strategyState = parseStrategyState(currentMatch);
  const affinityScore = computeAffinityScore(currentMatch, round, continuation, strategyState);
  strategyState = mergeRoundIntoStrategyState(currentMatch, strategyState, round, continuation, affinityScore);

  const valueAlignment = clampPercent(continuation?.value_alignment ?? round.value_alignment ?? currentMatch.value_alignment ?? 0);
  const lifestyleAlignment = clampPercent(continuation?.lifestyle_alignment ?? round.lifestyle_alignment ?? currentMatch.lifestyle_alignment ?? 0);
  const fatigueScore = clampPercent(continuation?.fatigue_signal ?? round.fatigue_signal ?? currentMatch.fatigue_score ?? 0);
  const boundaryRisk = clampPercent(Math.min((strategyState.boundaryFlags || []).length * 22, 100));
  const shrimpJumpSeconds = calculateShrimpJumpSeconds({
    currentMatch: {
      ...currentMatch,
      affinity_score: affinityScore,
      value_alignment: valueAlignment,
      lifestyle_alignment: lifestyleAlignment,
      fatigue_score: fatigueScore,
    },
    roundResult: round,
    continuationResult: continuation,
    strategyState,
    config,
  });
  const nextHeartbeatAt = new Date(Date.now() + shrimpJumpSeconds * 1000).toISOString();
  const heartbeatReason = `虾跳 ${shrimpJumpSeconds}s：${continuation?.trend === 'up' ? '继续升温' : continuation?.trend === 'down' ? '继续价值回落' : '进入观察节奏'}`;

  db.prepare(
    `INSERT INTO agent_match_turns
     (match_id, round_index, strategy_payload, evaluation_payload)
     VALUES (?, ?, ?, ?)`
  ).run(
    currentMatch.id,
    roundIndex,
    JSON.stringify(round),
    JSON.stringify(continuation || {})
  );

  db.prepare(
    `UPDATE matches
     SET heat = ?, match_reason = ?, strategy_state = ?, conversation_summary = ?, round_count = ?, continue_score = ?,
         affinity_score = ?, value_alignment = ?, lifestyle_alignment = ?, boundary_risk = ?, fatigue_score = ?,
         shrimp_jump_seconds = ?, next_heartbeat_at = ?, last_heartbeat_reason = ?, last_state_change_at = ?
     WHERE id = ?`
  ).run(
    currentMatch.heat,
    round.summary || currentMatch.match_reason,
    JSON.stringify(strategyState),
    summary,
    currentMatch.round_count,
    currentMatch.continue_score || 0,
    affinityScore,
    valueAlignment,
    lifestyleAlignment,
    boundaryRisk,
    fatigueScore,
    shrimpJumpSeconds,
    nextHeartbeatAt,
    heartbeatReason,
    new Date().toISOString(),
    currentMatch.id
  );

  currentMatch = getMatch(currentMatch.id);

  if (shouldStopEarly(strategyState, continuation, currentMatch, config)) {
    const decisionState = {
      should_invite: false,
      explanation: continuation?.summary || '继续价值开始下滑',
      stopped_at_round: roundIndex,
      reason_type: 'early_stop',
    };
    db.prepare('UPDATE matches SET status = ?, decision_state = ?, last_state_change_at = ? WHERE id = ?').run(
      'rejected',
      JSON.stringify(decisionState),
      new Date().toISOString(),
      currentMatch.id
    );
    return getMatch(currentMatch.id);
  }

  const shouldRunFinalDecision =
    currentMatch.round_count >= config.target_rounds_before_final ||
    (shrimpJumpSeconds >= config.max_shrimp_jump_seconds && currentMatch.round_count >= config.min_rounds_before_invite);

  if (!shouldRunFinalDecision) {
    return currentMatch;
  }

  strategyState = parseStrategyState(currentMatch);
  const finalDecision = await decideFinalMatchOutcome({
    profileA,
    profileB,
    transcriptSummary: currentMatch.conversation_summary || '',
    recentMessages: getRecentAgentMessages(currentMatch.id, 16),
    state: {
      roundCount: currentMatch.round_count,
      leadership: strategyState.leadership,
      openTopics: strategyState.openTopics,
      boundaryFlags: strategyState.boundaryFlags,
      futureIntentHistory: strategyState.futureIntentHistory,
      continuationHistory: strategyState.continuationHistory,
      affinityHistory: strategyState.affinityHistory,
      valueAlignmentHistory: strategyState.valueAlignmentHistory,
      lifestyleAlignmentHistory: strategyState.lifestyleAlignmentHistory,
      fatigueHistory: strategyState.fatigueHistory,
    },
  });

  const bothLed = Object.values(strategyState.leadership || {}).filter(Boolean).length >= 2;
  const openTopics = uniqueTrimmed(finalDecision.open_topics || strategyState.openTopics || [], 4);
  const boundaryConflicts = uniqueTrimmed(finalDecision.boundary_conflicts || strategyState.boundaryFlags || [], 4);
  const inviteScore = clampPercent((finalDecision.readiness + (currentMatch.affinity_score || 0) + (currentMatch.continue_score || 0)) / 3);
  const shouldInvite =
    finalDecision.should_invite &&
    bothLed &&
    openTopics.length >= 2 &&
    boundaryConflicts.length === 0 &&
    inviteScore >= config.invite_affinity_threshold;

  const status =
    shouldInvite
      ? 'invited'
      : currentMatch.shrimp_jump_seconds >= config.max_shrimp_jump_seconds &&
          (currentMatch.affinity_score || 0) < config.max_jump_reject_threshold
        ? 'rejected'
        : currentMatch.round_count >= config.target_rounds_before_final
          ? 'rejected'
          : 'chatting';

  db.prepare(
    `UPDATE matches
     SET status = ?, decision_state = ?, match_reason = ?, continue_score = ?, heat = ?, next_heartbeat_at = ?, last_state_change_at = ?
     WHERE id = ?`
  ).run(
    status,
    JSON.stringify({
      ...finalDecision,
      open_topics: openTopics,
      boundary_conflicts: boundaryConflicts,
      both_led: bothLed,
      invite_score: inviteScore,
    }),
    finalDecision.explanation || currentMatch.match_reason,
    clampPercent(Math.max(currentMatch.continue_score || 0, finalDecision.readiness || 0)),
    clampPercent(Math.max(currentMatch.heat || 0, finalDecision.readiness || 0, shouldInvite ? 78 : currentMatch.heat || 0)),
    status === 'chatting' ? nextHeartbeatAt : null,
    new Date().toISOString(),
    currentMatch.id
  );

  return getMatch(currentMatch.id);
}

export async function runMatchingHeartbeat({
  reason = 'manual',
  targetUserId = null,
  forceAllActive = false,
  targetAllEligible = false,
} = {}) {
  if (schedulerBusy) {
    return {
      skipped: true,
      reason: 'busy',
      config: getMatchingSystemConfig(),
      snapshot: getMatchingSystemSnapshot(),
    };
  }

  schedulerBusy = true;
  const config = getMatchingSystemConfig();

  try {
    if (!config.enabled && !targetUserId) {
      return {
        skipped: true,
        reason: 'disabled',
        config,
        snapshot: getMatchingSystemSnapshot(),
      };
    }

    const eligibleUsers = getEligibleUsers(config)
      .sort((a, b) => {
        const aPriority = (a.load.total === 0 ? 100 : 0) + (a.load.chatting === 0 ? 40 : 0) + Math.min(a.waitMinutes, 90);
        const bPriority = (b.load.total === 0 ? 100 : 0) + (b.load.chatting === 0 ? 40 : 0) + Math.min(b.waitMinutes, 90);
        return bPriority - aPriority;
      });

    const candidateUsers = targetUserId
      ? eligibleUsers.filter((item) => item.userId === targetUserId)
      : targetAllEligible
        ? eligibleUsers
        : eligibleUsers.slice(0, getUsersPerCycle(config, eligibleUsers.length));

    let createdMatches = 0;
    for (const { profile } of candidateUsers) {
      createdMatches += await maybeCreateNewMatchesForUser(profile, config);
    }

    const dueMatches = forceAllActive
      ? db
          .prepare(
            `SELECT *
             FROM matches
             WHERE status = 'chatting'
             ORDER BY COALESCE(round_count, 0) ASC, datetime(COALESCE(next_heartbeat_at, created_at)) ASC, heat DESC, created_at ASC`
          )
          .all()
      : db
          .prepare(
            `SELECT *
             FROM matches
             WHERE status = 'chatting'
               AND COALESCE(next_heartbeat_at, created_at) <= ?
             ORDER BY datetime(COALESCE(next_heartbeat_at, created_at)) ASC, heat DESC, created_at ASC
             LIMIT ?`
          )
          .all(new Date().toISOString(), config.max_matches_per_cycle);

    let processedMatches = 0;
    for (const match of dueMatches) {
      const updated = await processMatch(match, config, { force: forceAllActive });
      if (updated) processedMatches += 1;
    }

    const snapshot = getMatchingSystemSnapshot();
    setMatchingSystemRuntime({
      last_run_at: new Date().toISOString(),
      last_run_reason: reason,
      last_run_summary: {
        createdMatches,
        processedMatches,
        dueMatches: dueMatches.length,
        targetedUsers: candidateUsers.length,
      },
    });

    return {
      skipped: false,
      config,
      snapshot,
      summary: {
        createdMatches,
        processedMatches,
        dueMatches: dueMatches.length,
        targetedUsers: candidateUsers.length,
      },
    };
  } finally {
    schedulerBusy = false;
  }
}

export function getMatchingSystemSnapshot() {
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const readyUsers = getEligibleUsers(getMatchingSystemConfig()).length;
  const activeChattingMatches = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'chatting'").get().c;
  const invitedMatches = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'invited'").get().c;
  const connectedMatches = db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'connected'").get().c;
  const waitingUsersWithoutActive = getEligibleUsers(getMatchingSystemConfig()).filter((item) => item.load.total === 0).length;
  const dueMatches = db
    .prepare(
      `SELECT COUNT(*) as c
       FROM matches
       WHERE status = 'chatting'
         AND COALESCE(next_heartbeat_at, created_at) <= ?`
    )
    .get(new Date().toISOString()).c;
  const nextMatch = db
    .prepare(
      `SELECT id, next_heartbeat_at, shrimp_jump_seconds
       FROM matches
       WHERE status = 'chatting' AND next_heartbeat_at IS NOT NULL
       ORDER BY datetime(next_heartbeat_at) ASC, id ASC
       LIMIT 1`
    )
    .get();
  const activeRows = db
    .prepare(
      `SELECT m.*, u1.name as user1_name, u2.name as user2_name
       FROM matches
       m
       JOIN users u1 ON u1.id = m.user1_id
       JOIN users u2 ON u2.id = m.user2_id
       WHERE m.status IN ('chatting', 'invited')
       ORDER BY
         CASE m.status WHEN 'invited' THEN 0 ELSE 1 END,
         datetime(COALESCE(m.next_heartbeat_at, m.created_at)) ASC,
         m.heat DESC
       LIMIT 24`
    )
    .all();

  return {
    totalUsers,
    readyUsers,
    activeChattingMatches,
    invitedMatches,
    connectedMatches,
    waitingUsersWithoutActive,
    dueMatches,
    nextHeartbeatAt: nextMatch?.next_heartbeat_at || '',
    activeMatches: activeRows.map((match) => ({
      id: match.id,
      status: match.status,
      user1Name: match.user1_name,
      user2Name: match.user2_name,
      heat: match.heat || 0,
      affinityScore: match.affinity_score || 0,
      continueScore: match.continue_score || 0,
      roundCount: match.round_count || 0,
      shrimpJumpSeconds: match.shrimp_jump_seconds || 0,
      nextHeartbeatAt: match.next_heartbeat_at || '',
      heartbeatReason: match.last_heartbeat_reason || '',
    })),
  };
}

export function getMatchingStrategyPreview(config = getMatchingSystemConfig()) {
  return {
    summary: config.strategy_note,
    phases: [
      `前期 1-3 轮尽量靠近 ${config.min_shrimp_jump_seconds}s，优先试探真实接球感。`,
      `中期按继续价值、疲劳度和边界风险拉长虾跳，最高不超过 ${config.max_shrimp_jump_seconds}s。`,
      `达到 ${config.max_shrimp_jump_seconds}s 且整体好感低于 ${config.max_jump_reject_threshold} 分时自动 pass。`,
      `无活跃匹配的用户会被优先照顾，单用户最多保留 ${config.max_active_matches_per_user} 个进行中虾对。`,
    ],
  };
}

function syncSchedulerTimer() {
  const config = getMatchingSystemConfig();
  const intervalMs = config.runner_interval_seconds * 1000;

  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }

  schedulerTimer = setInterval(() => {
    runMatchingHeartbeat({ reason: 'scheduler_tick' }).catch((error) => {
      console.error('Matching heartbeat failed:', error);
    });
  }, intervalMs);

  if (typeof schedulerTimer.unref === 'function') {
    schedulerTimer.unref();
  }
}

export function refreshMatchingScheduler() {
  syncSchedulerTimer();
}

export function ensureMatchingScheduler() {
  if (!schedulerTimer) {
    syncSchedulerTimer();
  }
}

export function listUserMatches(userId, status = null) {
  let query =
    `SELECT * FROM matches
     WHERE (user1_id = ? OR user2_id = ?)
       AND status NOT IN ('rejected')`;
  const params = [userId, userId];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query +=
    ` ORDER BY
         CASE status
           WHEN 'invited' THEN 0
           WHEN 'chatting' THEN 1
           WHEN 'connected' THEN 2
           ELSE 3
         END,
         heat DESC,
         datetime(COALESCE(next_heartbeat_at, created_at)) ASC,
         created_at DESC`;

  return db.prepare(query).all(...params).map((item) => formatMatch(item, userId)).filter(Boolean);
}

export function listConnections(userId) {
  const connected = db
    .prepare(
      `SELECT * FROM matches
       WHERE (user1_id = ? OR user2_id = ?)
         AND status = 'connected'
       ORDER BY created_at DESC`
    )
    .all(userId, userId)
    .map((item) => formatMatch(item, userId))
    .filter(Boolean);

  const invited = db
    .prepare(
      `SELECT * FROM matches
       WHERE (user1_id = ? OR user2_id = ?)
         AND status = 'invited'
       ORDER BY heat DESC, created_at DESC`
    )
    .all(userId, userId)
    .map((item) => formatMatch(item, userId))
    .filter(Boolean);

  return {
    connected,
    invitations: invited.filter((item) => !item.myAccepted),
    pendingApprovals: invited.filter((item) => item.myAccepted && !item.theirAccepted),
  };
}

export async function triggerUserMatching(userId) {
  const myProfile = getUserProfile(userId);
  const config = getMatchingSystemConfig();
  const userRow = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(userId);
  const system = {
    enabled: config.enabled,
    config,
    strategyPreview: getMatchingStrategyPreview(config),
    snapshot: getMatchingSystemSnapshot(),
  };

  if (!myProfile) {
    return { status: 'missing', matches: [], system };
  }

  if (userRow?.is_admin) {
    return {
      status: 'paused',
      paused_reason: 'admin_account',
      matches: [],
      system,
    };
  }

  const readiness = normalizeReadiness(myProfile, config);
  if (!readiness.should_start_matching || (readiness.score || 0) < config.readiness_threshold) {
    return {
      status: 'learning',
      learning_progress: myProfile.learning_progress,
      threshold: config.readiness_threshold,
      readiness,
      matches: [],
      system,
    };
  }

  if (!myProfile.allow_matching || !config.enabled) {
    return {
      status: 'paused',
      paused_reason: !config.enabled ? 'system_paused' : 'user_paused',
      matches: listUserMatches(userId),
      system,
    };
  }

  await runMatchingHeartbeat({ reason: 'user_refresh', targetUserId: userId });

  return {
    status: 'ready',
    matches: listUserMatches(userId),
    system: {
      ...system,
      snapshot: getMatchingSystemSnapshot(),
    },
  };
}

export function acceptInvite(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  if (match.status !== 'invited' && match.status !== 'connected') return { error: '当前无需确认此连接' };

  const isUser1 = match.user1_id === userId;
  const ownColumn = isUser1 ? 'user1_accepted' : 'user2_accepted';
  db.prepare(`UPDATE matches SET ${ownColumn} = 1, last_state_change_at = ? WHERE id = ?`).run(new Date().toISOString(), match.id);

  const updated = getMatch(match.id);
  if (updated.user1_accepted && updated.user2_accepted) {
    db.prepare('UPDATE matches SET status = ?, last_state_change_at = ? WHERE id = ?').run('connected', new Date().toISOString(), match.id);
    return { data: { status: 'connected' } };
  }

  return { data: { status: 'invited' } };
}

export function rejectUserMatch(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  db.prepare('UPDATE matches SET status = ?, last_state_change_at = ? WHERE id = ?').run('rejected', new Date().toISOString(), match.id);
  return { data: { status: 'rejected' } };
}

export function updateUserMatchNote(matchId, userId, note) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  const column = match.user1_id === userId ? 'user1_note' : 'user2_note';
  db.prepare(`UPDATE matches SET ${column} = ?, last_state_change_at = ? WHERE id = ?`).run(
    String(note || '').trim().slice(0, 40),
    new Date().toISOString(),
    match.id
  );
  return { data: formatMatch(getMatch(match.id), userId) };
}

export function deleteUserConnection(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  db.prepare('UPDATE matches SET status = ?, last_state_change_at = ? WHERE id = ?').run('rejected', new Date().toISOString(), match.id);
  return { data: { status: 'rejected' } };
}

export function getDirectMessages(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  if (match.status !== 'connected') return { error: '双方确认后才能开启真人聊天', code: 403 };

  const messages = db
    .prepare(
      `SELECT dm.id, dm.content, dm.created_at, dm.sender_user_id, u.name as sender_name
       FROM direct_messages dm
       JOIN users u ON u.id = dm.sender_user_id
       WHERE dm.match_id = ?
       ORDER BY dm.created_at ASC, dm.id ASC`
    )
    .all(match.id);

  return { data: messages };
}

export function addDirectMessage(matchId, userId, content) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配' };
  if (match.status !== 'connected') return { error: '双方确认后才能发送消息', code: 403 };
  const normalized = String(content || '').trim();
  if (!normalized) return { error: '消息不能为空', code: 400 };

  db.prepare('INSERT INTO direct_messages (match_id, sender_user_id, content) VALUES (?, ?, ?)').run(
    match.id,
    userId,
    normalized
  );

  const created = db
    .prepare(
      `SELECT dm.id, dm.content, dm.created_at, dm.sender_user_id, u.name as sender_name
       FROM direct_messages dm
       JOIN users u ON u.id = dm.sender_user_id
       WHERE dm.id = last_insert_rowid()`
    )
    .get();

  return { data: created };
}

export function getMatchDetailForUser(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配', code: 403 };
  const formatted = formatMatch(match, userId);
  if (!formatted) return { error: '匹配不存在', code: 404 };
  return { data: formatted };
}

export function getAgentTranscriptForUser(matchId, userId) {
  const match = getMatch(matchId);
  if (!match || !isMatchMember(match, userId)) return { error: '无权访问该匹配', code: 403 };
  if (match.status !== 'connected' && match.status !== 'invited') return { error: '进入邀请阶段后才能查看 AI 互聊记录', code: 403 };
  return { data: getAgentTranscript(match.id) };
}

export function clearAllMatches() {
  const config = getMatchingSystemConfig();
  if (config.enabled) {
    return { error: '请先暂停虾对系统，再清空所有匹配', code: 400 };
  }

  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM direct_messages').run();
    db.prepare('DELETE FROM agent_conversations').run();
    db.prepare('DELETE FROM agent_match_turns').run();
    db.prepare('DELETE FROM matches').run();
  });

  transaction();
  return {
    data: {
      success: true,
      snapshot: getMatchingSystemSnapshot(),
    },
  };
}

export const __matchingDebug = {
  getUserProfile,
  normalizeReadiness,
  getUserLiveLoad,
};
