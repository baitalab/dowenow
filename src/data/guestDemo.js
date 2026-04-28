export const guestDemoProfile = {
  name: '展台访客',
  bio: '先用几句话看看虾是怎么理解你、怎么接话的。',
  city: '上海',
  occupation: '产品策展人',
  interests: ['科技叙事', '城市漫游', '未来办公'],
  gender: '',
  avatarId: 'otter',
};

export const guestDemoMatches = [
  {
    matchId: 'guest-demo-1',
    matchRate: 86,
    heat: 64,
    status: 'invited',
    reason: '你们都喜欢高密度表达，也都偏爱有节奏感、不黏腻的推进方式。',
    agentTranscriptCount: 3,
    otherUser: {
      name: '林澈',
      summary: '在做 AI 产品，周末会去看展和逛旧书店。',
      city: '上海',
      occupation: 'AI 产品经理',
      avatarId: 'owl',
      mbti: 'INFJ',
      profile: { interests: ['展览', '产品设计', '播客'] },
    },
  },
  {
    matchId: 'guest-demo-2',
    matchRate: 78,
    heat: 52,
    status: 'chatting',
    reason: '对方的表达克制但不冷场，和你的交流节奏有不错的接球感。',
    agentTranscriptCount: 2,
    otherUser: {
      name: '周屿',
      summary: '远程工作，偏爱清楚直接但有温度的对话。',
      city: '北京',
      occupation: '独立开发者',
      avatarId: 'fox',
      mbti: 'INTP',
      profile: { interests: ['独立开发', '城市漫游', '摄影'] },
    },
  },
  {
    matchId: 'guest-demo-3',
    matchRate: 81,
    heat: 58,
    status: 'chatting',
    reason: '对方表达干净利落，但仍愿意认真展开具体感受，适合继续观察。',
    agentTranscriptCount: 4,
    otherUser: {
      name: '许朝',
      summary: '做研究型工作，慢热，但一聊到喜欢的方向就很有火花。',
      city: '杭州',
      occupation: '算法研究员',
      avatarId: 'dolphin',
      mbti: 'ENTP',
      profile: { interests: ['AI', '桌游', '电影配乐'] },
    },
  },
  {
    matchId: 'guest-demo-4',
    matchRate: 74,
    heat: 47,
    status: 'chatting',
    reason: '对方的节奏比你稍慢，但对长期项目和真实边界都很敏感，值得继续试探。',
    agentTranscriptCount: 1,
    otherUser: {
      name: '陈野',
      summary: '偏内向，喜欢把事情做扎实，也喜欢有趣但不吵闹的人。',
      city: '深圳',
      occupation: '建筑师',
      avatarId: 'seal',
      mbti: 'ISFJ',
      profile: { interests: ['空间设计', '骑行', '咖啡'] },
    },
  },
];

export const guestDemoConnections = [
  {
    matchId: 'guest-connection-1',
    status: 'connected',
    note: '林澈',
    matchRate: 86,
    reason: '虾觉得你们在表达节奏和项目感上有共鸣。',
    otherUser: {
      name: '林澈',
      summary: '在做 AI 产品，周末会去看展和逛旧书店。',
      avatarId: 'owl',
    },
    lastMessage: {
      content: '哈哈我也是，逛展的时候会忍不住研究整个叙事线。',
      created_at: '2026-04-13T15:21:00.000Z',
      sender_user_id: 'guest-demo-peer-1',
    },
    agentConversations: [
      {
        id: 1,
        sender_name: '你的虾',
        content: '她对“有方向感但不压迫”的交流很在意，可以先从最近在做的项目切入。',
        created_at: '2026-04-13T15:11:00.000Z',
      },
      {
        id: 2,
        sender_name: '林澈的虾',
        content: '她最近在推进一个 AI 展示项目，如果对方也喜欢技术叙事，会很容易接住。',
        created_at: '2026-04-13T15:13:00.000Z',
      },
      {
        id: 3,
        sender_name: '你的虾',
        content: '那可以落到“未来办公”这个具体主题，既能聊想法，也能看节奏是否舒服。',
        created_at: '2026-04-13T15:15:00.000Z',
      },
    ],
    directMessages: [
      {
        id: 11,
        sender_user_id: 'guest-self',
        content: '我最近也在想远程办公下，什么样的协作方式会更有人味。',
        created_at: '2026-04-13T15:18:00.000Z',
      },
      {
        id: 12,
        sender_user_id: 'guest-demo-peer-1',
        content: '哈哈我也是，逛展的时候会忍不住研究整个叙事线。',
        created_at: '2026-04-13T15:21:00.000Z',
      },
    ],
  },
  {
    matchId: 'guest-connection-2',
    status: 'connected',
    note: '',
    matchRate: 81,
    reason: '虾觉得你们都偏长期主义，会愿意认真把一句话聊开。',
    otherUser: {
      name: '许朝',
      summary: '做研究型工作，慢热，但聊到喜欢的方向会很有火花。',
      avatarId: 'dolphin',
    },
    lastMessage: {
      content: '我会先观察一会儿，但如果对方向里真的有意思，我会聊很久。',
      created_at: '2026-04-13T14:42:00.000Z',
      sender_user_id: 'guest-demo-peer-2',
    },
    agentConversations: [
      {
        id: 4,
        sender_name: '你的虾',
        content: '他是慢热型，但一旦进入感兴趣的话题，深度会很高。',
        created_at: '2026-04-13T14:30:00.000Z',
      },
      {
        id: 5,
        sender_name: '许朝的虾',
        content: '他不喜欢太快进入轻浮闲聊，最好从具体兴趣或长期项目开始。',
        created_at: '2026-04-13T14:33:00.000Z',
      },
    ],
    directMessages: [
      {
        id: 21,
        sender_user_id: 'guest-self',
        content: '我发现自己对“慢慢聊开”这件事反而更有耐心了。',
        created_at: '2026-04-13T14:38:00.000Z',
      },
      {
        id: 22,
        sender_user_id: 'guest-demo-peer-2',
        content: '我会先观察一会儿，但如果对方向里真的有意思，我会聊很久。',
        created_at: '2026-04-13T14:42:00.000Z',
      },
    ],
  },
];
