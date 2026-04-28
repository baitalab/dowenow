const ANIMAL_AVATARS = [
  { id: 'otter', emoji: '🦦', label: 'Otter', keywords: ['聊天', '朋友', '热闹', '社交', 'team', 'friend'], trait: 'extraversion' },
  { id: 'fox', emoji: '🦊', label: 'Fox', keywords: ['创意', '设计', '策略', 'creative', 'design', 'idea'], trait: 'openness' },
  { id: 'owl', emoji: '🦉', label: 'Owl', keywords: ['阅读', '思考', '研究', '学习', 'read', 'study'], trait: 'conscientiousness' },
  { id: 'wolf', emoji: '🐺', label: 'Wolf', keywords: ['边界', '独处', '深度', 'boundary', 'calm', 'independent'], trait: 'directness' },
  { id: 'dolphin', emoji: '🐬', label: 'Dolphin', keywords: ['海边', '旅行', '共鸣', 'travel', 'joy', 'explore'], trait: 'openness' },
  { id: 'rabbit', emoji: '🐰', label: 'Rabbit', keywords: ['温柔', '治愈', '陪伴', 'gentle', 'soft', 'care'], trait: 'agreeableness' },
  { id: 'cat', emoji: '🐱', label: 'Cat', keywords: ['慢热', '敏感', '细腻', '独处', 'quiet', 'sensitive'], trait: 'neuroticism' },
  { id: 'dog', emoji: '🐶', label: 'Dog', keywords: ['真诚', '可靠', '陪伴', 'loyal', 'warm', 'trust'], trait: 'agreeableness' },
  { id: 'panda', emoji: '🐼', label: 'Panda', keywords: ['轻松', '可爱', '日常', 'soft', 'cute', 'relax'], trait: 'agreeableness' },
  { id: 'tiger', emoji: '🐯', label: 'Tiger', keywords: ['行动', '野心', '目标', 'build', 'focus', 'drive'], trait: 'conscientiousness' },
  { id: 'bear', emoji: '🐻', label: 'Bear', keywords: ['稳定', '安全感', '踏实', 'stable', 'secure', 'steady'], trait: 'conscientiousness' },
  { id: 'deer', emoji: '🦌', label: 'Deer', keywords: ['审美', '自然', '温和', 'nature', 'beauty', 'slow'], trait: 'emotionality' },
  { id: 'whale', emoji: '🐋', label: 'Whale', keywords: ['深聊', '深度', '哲学', 'deep', 'meaning', 'long talk'], trait: 'openness' },
  { id: 'koala', emoji: '🐨', label: 'Koala', keywords: ['慢节奏', '舒适', '松弛', 'cozy', 'slow', 'comfort'], trait: 'formality' },
  { id: 'penguin', emoji: '🐧', label: 'Penguin', keywords: ['秩序', '认真', '清晰', 'order', 'clear', 'plan'], trait: 'conscientiousness' },
  { id: 'red-panda', emoji: '🦝', label: 'Raccoon', keywords: ['有趣', '古怪', '夜晚', 'fun', 'quirky', 'playful'], trait: 'openness' },
  { id: 'capybara', emoji: '🦫', label: 'Capybara', keywords: ['稳定', '不内耗', '轻松', 'calm', 'easy', 'peace'], trait: 'agreeableness' },
  { id: 'seal', emoji: '🦭', label: 'Seal', keywords: ['治愈', '轻松', '日常', 'healing', 'chill', 'gentle'], trait: 'agreeableness' },
  { id: 'parrot', emoji: '🦜', label: 'Parrot', keywords: ['表达', '外向', '内容', 'speak', 'content', 'outgoing'], trait: 'extraversion' },
  { id: 'horse', emoji: '🐴', label: 'Horse', keywords: ['自由', '远方', '成长', 'freedom', 'journey', 'move'], trait: 'openness' },
  { id: 'frog', emoji: '🐸', label: 'Frog', keywords: ['轻松', '搞笑', '玩梗', 'meme', 'funny', 'casual'], trait: 'extraversion' },
  { id: 'hamster', emoji: '🐹', label: 'Hamster', keywords: ['日常', '碎碎念', '可爱', 'daily', 'small joy', 'cute'], trait: 'emotionality' },
  { id: 'eagle', emoji: '🦅', label: 'Eagle', keywords: ['清楚', '直接', '目标', 'sharp', 'direct', 'vision'], trait: 'directness' },
  { id: 'duck', emoji: '🦆', label: 'Duck', keywords: ['轻盈', '灵动', '好玩', 'light', 'social', 'move'], trait: 'extraversion' },
  { id: 'swan', emoji: '🦢', label: 'Swan', keywords: ['高级', '优雅', '审美', 'elegant', 'grace', 'taste'], trait: 'formality' },
  { id: 'octopus', emoji: '🐙', label: 'Octopus', keywords: ['多线程', '技术', '好奇', 'code', 'tech', 'curious'], trait: 'openness' },
  { id: 'bee', emoji: '🐝', label: 'Bee', keywords: ['效率', '执行', '工作', 'efficient', 'work', 'discipline'], trait: 'conscientiousness' },
  { id: 'butterfly', emoji: '🦋', label: 'Butterfly', keywords: ['变化', '表达', '情绪', 'change', 'emotion', 'story'], trait: 'emotionality' },
  { id: 'orca', emoji: '🐋', label: 'Orca', keywords: ['高冷', '力量', '边界', 'cool', 'power', 'distance'], trait: 'directness' },
  { id: 'hedgehog', emoji: '🦔', label: 'Hedgehog', keywords: ['边界', '敏感', '慢熟', 'careful', 'private', 'introvert'], trait: 'neuroticism' },
];

const TRAIT_WEIGHTS = {
  openness: ['fox', 'dolphin', 'whale', 'octopus', 'horse'],
  conscientiousness: ['owl', 'penguin', 'bee', 'tiger', 'bear'],
  extraversion: ['otter', 'parrot', 'frog', 'duck', 'dolphin'],
  agreeableness: ['dog', 'rabbit', 'capybara', 'seal', 'panda'],
  neuroticism: ['cat', 'hedgehog'],
  formality: ['swan', 'penguin', 'owl'],
  directness: ['wolf', 'eagle', 'orca'],
  emotionality: ['butterfly', 'deer', 'hamster'],
};

function stableHash(text) {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function scoreByTrait(scores, ids, weight) {
  ids.forEach((id) => {
    scores[id] = (scores[id] || 0) + weight;
  });
}

export function getAnimalAvatarMeta(id) {
  return ANIMAL_AVATARS.find((item) => item.id === id) || null;
}

export function listAnimalAvatars() {
  return ANIMAL_AVATARS;
}

export function recommendAnimalAvatar({ name = '', interests = [], summary = '', traits = {}, communicationStyle = {}, history = [] }) {
  const signalText = [name, summary, ...interests, ...history].join(' ').toLowerCase();
  const scores = Object.fromEntries(ANIMAL_AVATARS.map((item) => [item.id, 0]));

  ANIMAL_AVATARS.forEach((avatar) => {
    avatar.keywords.forEach((keyword) => {
      if (signalText.includes(String(keyword).toLowerCase())) {
        scores[avatar.id] += 3;
      }
    });
  });

  if ((traits.openness || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.openness, 3);
  if ((traits.conscientiousness || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.conscientiousness, 3);
  if ((traits.extraversion || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.extraversion, 3);
  if ((traits.agreeableness || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.agreeableness, 3);
  if ((traits.neuroticism || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.neuroticism, 2);
  if ((communicationStyle.formality || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.formality, 2);
  if ((communicationStyle.directness || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.directness, 2);
  if ((communicationStyle.emotionality || 0) >= 0.66) scoreByTrait(scores, TRAIT_WEIGHTS.emotionality, 2);

  const ranked = [...ANIMAL_AVATARS].sort((a, b) => scores[b.id] - scores[a.id]);
  const topScore = scores[ranked[0].id];

  if (topScore <= 0) {
    return ANIMAL_AVATARS[stableHash(signalText || name || 'avatar') % ANIMAL_AVATARS.length];
  }

  const topGroup = ranked.filter((item) => scores[item.id] === topScore);
  return topGroup[stableHash(signalText || name || 'avatar') % topGroup.length];
}

export function validateAnimalAvatarId(id) {
  return Boolean(getAnimalAvatarMeta(id));
}
