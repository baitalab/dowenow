import 'dotenv/config';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, '..', 'friendshrimp.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const passwordHash = bcrypt.hashSync('123456', 10);

const seededUsers = [
  {
    name: 'user1',
    email: 'user1@seed.local',
    bio: '全栈工程师，喜欢长期项目、阅读和慢节奏深聊，希望认识能一起做事也能一起放松的人。',
    interests: ['编程', '阅读', '产品', '咖啡'],
    socialPreference: 'similar',
    learningProgress: 58,
    personality: {
      traits: { openness: 0.82, conscientiousness: 0.77, extraversion: 0.42, agreeableness: 0.73, neuroticism: 0.28 },
      interests: ['编程', '阅读', '产品', '咖啡'],
      values: ['长期主义', '真实表达', '高质量协作'],
      communication_style: { formality: 0.52, directness: 0.68, emotionality: 0.46 },
      summary: '偏理性但不冷，适合和愿意持续交流、一起投入事情的人建立连接。',
      conversation_openers: ['最近在做的项目', '读过的书和观点', '生活节奏'],
    },
    conversation: [
      ['assistant', '你好，我是你的虾聊 AI。先从你最近最投入的一件事开始聊吧。'],
      ['user', '我最近在做一个独立产品，白天上班，晚上继续推进。'],
      ['assistant', '这种双线并行很考验节奏管理。你是更享受打磨细节，还是更享受把东西上线？'],
      ['user', '更喜欢把复杂东西慢慢理顺，然后看到它真的被人用起来。'],
      ['assistant', '听起来你对“有用”这件事挺在意的。工作之外你怎么让自己放松？'],
      ['user', '会看书，也会一个人去咖啡馆坐着，想事情。'],
      ['assistant', '所以你需要的关系可能不是热闹，而是能和你一起深入的人。'],
      ['user', '对，我不排斥认识新人，但希望交流有内容。'],
    ],
  },
  {
    name: 'user2',
    email: 'user2@seed.local',
    bio: '播客编辑，喜欢城市漫游、展览和访谈式聊天，想认识能交换观察和故事的人。',
    interests: ['播客', '城市', '展览', '写作'],
    socialPreference: 'different',
    learningProgress: 61,
    personality: {
      traits: { openness: 0.91, conscientiousness: 0.63, extraversion: 0.66, agreeableness: 0.79, neuroticism: 0.34 },
      interests: ['播客', '城市', '展览', '写作'],
      values: ['观察力', '开放性', '叙事感'],
      communication_style: { formality: 0.36, directness: 0.54, emotionality: 0.72 },
      summary: '喜欢通过对话认识一个人，适合和有独特视角、愿意分享体验的人交流。',
      conversation_openers: ['最近看过的展', '某座城市给人的感觉', '为什么开始做内容'],
    },
    conversation: [
      ['assistant', '今天想先聊哪一面？你的工作、兴趣，还是最近在想的人和关系？'],
      ['user', '聊工作吧，我在做一档人物播客，最近采访了很多自由职业者。'],
      ['assistant', '那你应该很会从对话里捕捉一个人的节奏。你会被什么样的人吸引？'],
      ['user', '有观察力的人吧，不一定健谈，但说出来的话有东西。'],
      ['assistant', '明白了，所以你更在意对方的感受力和视角，而不是表面的社交热度。'],
      ['user', '对，而且我还挺喜欢跨领域认识人的。'],
      ['assistant', '这会让你更适合那些能带来新视角、又愿意认真交流的人。'],
      ['user', '是，我很享受那种互相打开彼此世界的感觉。'],
    ],
  },
  {
    name: 'user3',
    email: 'user3@seed.local',
    bio: '材料研究生，平时做实验、爬山、做饭，想认识可靠、踏实、聊得久的人。',
    interests: ['科研', '登山', '做饭', '纪录片'],
    socialPreference: 'similar',
    learningProgress: 54,
    personality: {
      traits: { openness: 0.71, conscientiousness: 0.86, extraversion: 0.38, agreeableness: 0.76, neuroticism: 0.31 },
      interests: ['科研', '登山', '做饭', '纪录片'],
      values: ['稳定', '耐心', '真实'],
      communication_style: { formality: 0.58, directness: 0.61, emotionality: 0.4 },
      summary: '慢热且可靠，适合和有耐心、能持续相处的人建立长期联系。',
      conversation_openers: ['实验和日常', '周末怎么恢复精力', '最近做过的一顿饭'],
    },
    conversation: [
      ['assistant', '你平时的生活节奏更像连续冲刺，还是稳定推进？'],
      ['user', '稳定推进，我做实验不太能急。'],
      ['assistant', '那你应该也不太喜欢很浮的社交。'],
      ['user', '对，我比较慢热，但熟了之后会很稳定。'],
      ['assistant', '慢热其实是一种筛选机制。你更希望遇到什么样的人？'],
      ['user', '踏实一点的，能聊生活，也能聊各自正在做的事。'],
      ['assistant', '这会让你更适合那些重视陪伴感和长期互相理解的人。'],
      ['user', '是的，我不想要很快就散掉的关系。'],
    ],
  },
  {
    name: 'user4',
    email: 'user4@seed.local',
    bio: '视觉设计师，常看电影和舞台剧，喜欢高审美又不端着的交流，也想认识不同领域的人。',
    interests: ['设计', '电影', '舞台剧', '摄影'],
    socialPreference: 'different',
    learningProgress: 63,
    personality: {
      traits: { openness: 0.9, conscientiousness: 0.59, extraversion: 0.62, agreeableness: 0.7, neuroticism: 0.36 },
      interests: ['设计', '电影', '舞台剧', '摄影'],
      values: ['审美', '表达', '共鸣'],
      communication_style: { formality: 0.34, directness: 0.49, emotionality: 0.78 },
      summary: '感受力强，适合和有表达欲、也愿意分享日常体验的人互相靠近。',
      conversation_openers: ['最近打动你的作品', '一个空间的氛围', '审美和生活关系'],
    },
    conversation: [
      ['assistant', '你最近有哪种体验让你觉得“这就是我想要的生活感”？'],
      ['user', '上周看了一场小剧场演出，出来后和朋友在路边聊了很久。'],
      ['assistant', '你很在意那种被作品和对话共同点亮的瞬间。'],
      ['user', '对，我其实挺需要有审美和情绪流动的交流。'],
      ['assistant', '那你会更喜欢和哪些人相处？'],
      ['user', '有自己的感受力，但不故作姿态的人。'],
      ['assistant', '这类关系通常不是靠标签筛出来的，而是靠真实聊出来的。'],
      ['user', '完全同意。'],
    ],
  },
  {
    name: 'user5',
    email: 'user5@seed.local',
    bio: '游戏策划，爱桌游、独立游戏和健身，希望认识既有趣又有边界感的朋友。',
    interests: ['游戏', '桌游', '健身', '叙事'],
    socialPreference: 'similar',
    learningProgress: 57,
    personality: {
      traits: { openness: 0.83, conscientiousness: 0.64, extraversion: 0.57, agreeableness: 0.68, neuroticism: 0.35 },
      interests: ['游戏', '桌游', '健身', '叙事'],
      values: ['边界感', '趣味', '投入感'],
      communication_style: { formality: 0.31, directness: 0.74, emotionality: 0.49 },
      summary: '偏轻松直接，适合和有共同兴趣、同时尊重边界的人建立关系。',
      conversation_openers: ['最近玩的游戏', '为什么喜欢某种叙事', '线下活动'],
    },
    conversation: [
      ['assistant', '你更享受竞技、叙事，还是一起玩的氛围？'],
      ['user', '一起玩的氛围，但前提是大家别太消耗彼此。'],
      ['assistant', '所以你在关系里其实挺看重舒服和边界的。'],
      ['user', '是，不喜欢黏得太紧，但我会对真诚的人很投入。'],
      ['assistant', '这类偏好很适合和兴趣相近、但节奏成熟的人认识。'],
      ['user', '对，我更想要长期玩得来的朋友。'],
    ],
  },
  {
    name: 'user6',
    email: 'user6@seed.local',
    bio: '心理咨询方向从业者，喜欢散步、阅读和观察关系，希望认识愿意认真倾听的人。',
    interests: ['心理学', '散步', '阅读', '关系'],
    socialPreference: 'similar',
    learningProgress: 65,
    personality: {
      traits: { openness: 0.79, conscientiousness: 0.74, extraversion: 0.45, agreeableness: 0.88, neuroticism: 0.33 },
      interests: ['心理学', '散步', '阅读', '关系'],
      values: ['倾听', '边界', '理解'],
      communication_style: { formality: 0.52, directness: 0.44, emotionality: 0.76 },
      summary: '擅长理解人，也需要被理解，适合与温和但有思考深度的人建立稳定关系。',
      conversation_openers: ['最近在想的人际问题', '一本治愈你的书', '如何恢复自己'],
    },
    conversation: [
      ['assistant', '你在关系里最看重的是什么？'],
      ['user', '被认真听见吧，还有彼此有边界感。'],
      ['assistant', '那种“不是敷衍地回应，而是真的在听”的感觉？'],
      ['user', '对，我会很快感觉到对方有没有在场。'],
      ['assistant', '这意味着你更适合低噪音、但情绪质量高的连接。'],
      ['user', '是，我不需要热闹，但需要真诚。'],
    ],
  },
  {
    name: 'user7',
    email: 'user7@seed.local',
    bio: '产品经理，喜欢效率工具、跑步和播客，既想认识同行，也想认识和自己不一样的人。',
    interests: ['产品', '跑步', '播客', '效率'],
    socialPreference: 'different',
    learningProgress: 56,
    personality: {
      traits: { openness: 0.74, conscientiousness: 0.81, extraversion: 0.59, agreeableness: 0.66, neuroticism: 0.29 },
      interests: ['产品', '跑步', '播客', '效率'],
      values: ['成长', '结构感', '行动力'],
      communication_style: { formality: 0.46, directness: 0.79, emotionality: 0.38 },
      summary: '目标感强，适合和有行动力、能交换方法但不僵硬的人建立联系。',
      conversation_openers: ['最近复盘过的事', '跑步和工作节奏', '什么内容值得反复听'],
    },
    conversation: [
      ['assistant', '你会被什么样的人吸引去继续了解？'],
      ['user', '有行动力的人，我喜欢和有推进感的人相处。'],
      ['assistant', '那你会不会容易对太慢的人失去耐心？'],
      ['user', '会一点，但如果对方很有自己的世界，我也会好奇。'],
      ['assistant', '所以你其实同时需要效率感和新鲜视角。'],
      ['user', '是，这两者同时满足会很难得。'],
    ],
  },
  {
    name: 'user8',
    email: 'user8@seed.local',
    bio: '小学老师，喜欢手作、植物和社区活动，想认识温暖、有生活感、愿意长期来往的人。',
    interests: ['教育', '手作', '植物', '社区'],
    socialPreference: 'similar',
    learningProgress: 62,
    personality: {
      traits: { openness: 0.72, conscientiousness: 0.8, extraversion: 0.61, agreeableness: 0.89, neuroticism: 0.27 },
      interests: ['教育', '手作', '植物', '社区'],
      values: ['温暖', '稳定', '生活感'],
      communication_style: { formality: 0.48, directness: 0.43, emotionality: 0.7 },
      summary: '富有照顾力，也在寻找能持续回应的人，适合与温和稳定型连接。',
      conversation_openers: ['最近照顾的一株植物', '孩子们带来的惊喜', '社区里的小事'],
    },
    conversation: [
      ['assistant', '你的生活里有什么小事会让你觉得很满足？'],
      ['user', '周末整理阳台植物，或者和邻居一起做社区活动。'],
      ['assistant', '你很珍惜那种具体的、可感知的陪伴。'],
      ['user', '对，我不太追求刺激，更喜欢慢慢熟起来。'],
      ['assistant', '这让你特别适合那些愿意长期来往的人。'],
      ['user', '是，我想要的是有温度的关系。'],
    ],
  },
  {
    name: 'user9',
    email: 'user9@seed.local',
    bio: '自由摄影师，喜欢骑行、live house 和夜间散步，希望认识有表达欲和现场感的人。',
    interests: ['摄影', '骑行', '音乐现场', '街头'],
    socialPreference: 'different',
    learningProgress: 60,
    personality: {
      traits: { openness: 0.88, conscientiousness: 0.55, extraversion: 0.71, agreeableness: 0.67, neuroticism: 0.41 },
      interests: ['摄影', '骑行', '音乐现场', '街头'],
      values: ['自由', '现场感', '真实表达'],
      communication_style: { formality: 0.24, directness: 0.57, emotionality: 0.83 },
      summary: '偏即兴和感性，适合与有表达欲、愿意一起体验城市的人建立连接。',
      conversation_openers: ['最近拍到的瞬间', '城市夜晚', '一次难忘的现场'],
    },
    conversation: [
      ['assistant', '你更享受独处拍摄，还是和别人一起在城市里乱逛？'],
      ['user', '都喜欢，但遇到对的人一起逛会更开心。'],
      ['assistant', '什么样的人会让你觉得“可以一起去看看城市”？'],
      ['user', '愿意表达感受的人吧，不一定要专业，但得有自己的视角。'],
      ['assistant', '那你适合那些有生活感、也敢说出自己感受的人。'],
      ['user', '对，不然我会觉得太平。'],
    ],
  },
  {
    name: 'user10',
    email: 'user10@seed.local',
    bio: '创业公司运营，喜欢篮球、纪录片和历史播客，想认识能一起讨论现实问题的人。',
    interests: ['运营', '篮球', '纪录片', '历史'],
    socialPreference: 'different',
    learningProgress: 59,
    personality: {
      traits: { openness: 0.7, conscientiousness: 0.73, extraversion: 0.68, agreeableness: 0.69, neuroticism: 0.32 },
      interests: ['运营', '篮球', '纪录片', '历史'],
      values: ['现实感', '讨论', '连接效率'],
      communication_style: { formality: 0.41, directness: 0.72, emotionality: 0.44 },
      summary: '讨论欲强，适合和有现实观察、也愿意线下活动的人建立连接。',
      conversation_openers: ['一部纪录片带来的问题', '篮球和团队感', '历史里的现实感'],
    },
    conversation: [
      ['assistant', '你更喜欢轻松闲聊，还是带一点观点碰撞的聊天？'],
      ['user', '有观点碰撞会更有意思，但前提是别为了赢。'],
      ['assistant', '所以你要的是能对话的人，而不是辩论对手。'],
      ['user', '对，我喜欢一起把问题聊开。'],
      ['assistant', '那你也会更容易被那些有现实观察的人吸引。'],
      ['user', '是，最好还能一起打球或者看球。'],
    ],
  },
];

function clearExistingData() {
  const admin = db.prepare('SELECT id FROM users WHERE is_admin = 1 LIMIT 1').get();
  if (!admin) {
    throw new Error('Admin account is required before seeding.');
  }

  const adminId = admin.id;

  const matchIds = db
    .prepare('SELECT id FROM matches')
    .all()
    .map((item) => item.id);

  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM direct_messages').run();
    db.prepare('DELETE FROM agent_conversations').run();
    db.prepare('DELETE FROM matches').run();
    db.prepare('DELETE FROM conversations').run();
    db.prepare('DELETE FROM ai_agents WHERE user_id != ?').run(adminId);
    db.prepare('DELETE FROM users WHERE id != ?').run(adminId);

    if (matchIds.length > 0) {
      db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('matches','agent_conversations','direct_messages')").run();
    }

    db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('conversations','ai_agents','users')").run();
  });

  transaction();
}

function insertSeedUsers() {
  const insertUser = db.prepare(
    `INSERT INTO users
     (name, email, password_hash, bio, interests, social_preference, subscription_status, connection_limit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAgent = db.prepare(
    'INSERT INTO ai_agents (user_id, personality_traits, communication_style, learning_progress) VALUES (?, ?, ?, ?)'
  );
  const insertConversation = db.prepare(
    'INSERT INTO conversations (user_id, role, content) VALUES (?, ?, ?)'
  );

  for (const user of seededUsers) {
    const result = insertUser.run(
      user.name,
      user.email,
      passwordHash,
      user.bio,
      JSON.stringify(user.interests),
      user.socialPreference,
      'free',
      8
    );

    const userId = result.lastInsertRowid;
    insertAgent.run(
      userId,
      JSON.stringify({
        ...user.personality.traits,
        summary: user.personality.summary,
        values: user.personality.values,
        conversation_openers: user.personality.conversation_openers,
      }),
      JSON.stringify(user.personality.communication_style),
      user.learningProgress
    );

    for (const [role, content] of user.conversation) {
      insertConversation.run(userId, role, content);
    }
  }
}

console.log('Resetting seed users...');
clearExistingData();
insertSeedUsers();
console.log('Done. Accounts available: user1-user10 / password 123456');
