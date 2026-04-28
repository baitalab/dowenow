function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function countFilledTraits(traits = {}) {
  return ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'].filter(
    (key) => typeof traits[key] === 'number'
  ).length;
}

export function assessLearningProgress({ user = {}, agent = {}, history = [] }) {
  const interests = safeJsonParse(user.interests, []);
  const traits = safeJsonParse(agent.personality_traits, {});
  const communicationStyle = safeJsonParse(agent.communication_style, {});
  const personaCard = safeJsonParse(agent.persona_card, {});
  const readiness = safeJsonParse(agent.matching_readiness, {});
  const values = Array.isArray(traits.values) ? traits.values : [];
  const openers = Array.isArray(traits.conversation_openers) ? traits.conversation_openers : [];
  const userMessages = history.filter((item) => item.role === 'user');
  const userMessageCount = userMessages.length;
  const averageMessageLength =
    userMessages.length > 0
      ? userMessages.reduce((sum, item) => sum + String(item.content || '').trim().length, 0) / userMessages.length
      : 0;

  if (userMessageCount === 0) {
    return {
      overall: 0,
      dimensions: [
        { key: 'identity', progress: 0 },
        { key: 'rhythm', progress: 0 },
        { key: 'interests', progress: 0 },
        { key: 'personality', progress: 0 },
        { key: 'preference', progress: 0 },
      ],
    };
  }

  const dimensions = [
    {
      key: 'identity',
      progress: clamp(
        (user.city ? 42 : 0) +
          (user.occupation ? 38 : 0) +
          (user.gender ? 20 : 0)
      ),
    },
    {
      key: 'rhythm',
      progress: clamp(
        Math.min(userMessageCount, 8) * 10 +
          Math.min(averageMessageLength, 40) * 0.7 +
          (user.occupation ? 10 : 0) +
          (personaCard.expression_rhythm ? 16 : 0)
      ),
    },
    {
      key: 'interests',
      progress: clamp(
        Math.min(interests.length, 6) * 14 +
          Math.min(userMessageCount, 6) * 4 +
          (traits.summary ? 8 : 0) +
          (Array.isArray(personaCard.easy_topics) ? Math.min(personaCard.easy_topics.length, 4) * 7 : 0)
      ),
    },
    {
      key: 'personality',
      progress: clamp(
        countFilledTraits(traits) * 11 +
          (traits.mbti ? 18 : 0) +
          (traits.summary ? 18 : 0) +
          (personaCard.social_boundaries ? 12 : 0) +
          (personaCard.initiative_level ? 10 : 0)
      ),
    },
    {
      key: 'preference',
      progress: clamp(
        Object.keys(communicationStyle).length * 12 +
          Math.min(values.length, 4) * 10 +
          Math.min(openers.length, 3) * 8 +
          (user.social_preference ? 16 : 0) +
          (personaCard.relationship_preferences ? 12 : 0) +
          (typeof readiness.score === 'number' ? readiness.score * 0.25 : 0)
      ),
    },
  ];

  const overall =
    dimensions.length > 0
      ? clamp(dimensions.reduce((sum, item) => sum + item.progress, 0) / dimensions.length)
      : 0;

  return {
    overall,
    dimensions,
  };
}
