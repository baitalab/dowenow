import bcrypt from 'bcryptjs';

const DEMO_USERS = [
  {
    name: '南岛',
    email: 'nandao@demo.local',
    shrimpId: 'nandao',
    gender: 'female',
    city: '上海',
    occupation: '产品策划',
    bio: '喜欢播客、展览和城市散步，慢热但会认真回应，想认识有观察力的人。',
    interests: ['播客', '展览', '城市散步', '手冲'],
    socialPreference: 'different',
    avatarId: 'otter',
    summary: '喜欢从细节里认识一个人，偏好有观察力、愿意慢慢展开的交流。',
    values: ['真实表达', '观察力', '长期来往'],
    worldview: {
      beliefs: ['关系要慢慢长出来', '比热闹更看重在场感'],
      relationship_needs: ['需要认真回应', '喜欢有内容的来回'],
      lifestyle_rhythm: '慢热但稳定',
      conflict_style: '先理解再表达',
      confidence: 0.73,
      evidence: ['反复提到喜欢慢慢熟起来', '对高质量对话有明确偏好'],
    },
    personaCard: {
      expression_rhythm: '先观察再加深',
      social_boundaries: '讨厌空泛客套',
      easy_topics: ['展览', '城市观察', '播客'],
      impatience_triggers: ['敷衍回应', '只聊表面'],
      relationship_preferences: '喜欢有观察力的人',
      typical_message_length: 'medium',
      initiative_level: 'medium',
      voice_notes: '温和但不飘',
      decision_style: '慢慢确认',
      core_values: ['真实表达', '观察力', '长期来往'],
      emotional_needs: ['需要认真回应', '想要稳定互动'],
      lifestyle_rhythm: '慢热但稳定',
      conflict_style: '先理解再表达',
      curiosity_scope: '愿意跨圈层认识人',
      confidence: 0.75,
      evidence: ['喜欢访谈感聊天', '反复强调内容感'],
    },
    conversations: [
      ['assistant', '最近哪一段城市切片最让你想停下来多看一会？'],
      ['user', '地铁口旁边一家新开的花店，明明很小，但每天路过都觉得它很有生活感。'],
      ['assistant', '你会被这种细节打动，说明你不是只看大事件的人。'],
      ['user', '对，我特别喜欢那种很具体的小瞬间。'],
      ['assistant', '那你和人聊天时，应该也更喜欢能讲出具体观察的人。'],
      ['user', '是，我不在意对方多能说，但会在意他说的是不是有东西。'],
    ],
  },
  {
    name: '阿凛',
    email: 'alin@demo.local',
    shrimpId: 'alin',
    gender: 'male',
    city: '上海',
    occupation: '建筑师',
    bio: '做建筑方案，也喜欢摄影和通勤观察，偏安静，想认识节奏舒服的人。',
    interests: ['摄影', '展览', '咖啡', '通勤观察'],
    socialPreference: 'similar',
    avatarId: 'owl',
    summary: '安静、重节奏感，适合和不着急推进、又能聊出层次的人建立联系。',
    values: ['节奏感', '耐心', '审美'],
    worldview: {
      beliefs: ['关系里的节奏比密度更重要', '真实感比社交技巧更重要'],
      relationship_needs: ['需要呼吸感', '不喜欢被催促'],
      lifestyle_rhythm: '慢节奏高专注',
      conflict_style: '先消化再表达',
      confidence: 0.7,
      evidence: ['持续强调舒服的节奏', '偏好通勤观察和安静场景'],
    },
    personaCard: {
      expression_rhythm: '慢一点再打开',
      social_boundaries: '不喜欢被催促',
      easy_topics: ['建筑', '摄影', '空间感'],
      impatience_triggers: ['推进太快', '只聊热闹'],
      relationship_preferences: '想认识节奏舒服的人',
      typical_message_length: 'medium',
      initiative_level: 'low',
      voice_notes: '安静克制',
      decision_style: '先看一致性',
      core_values: ['节奏感', '耐心', '审美'],
      emotional_needs: ['需要呼吸感', '希望被理解节奏'],
      lifestyle_rhythm: '慢节奏高专注',
      conflict_style: '先消化再表达',
      curiosity_scope: '偏好同频气场',
      confidence: 0.72,
      evidence: ['强调舒服的节奏', '对空间和安静有偏好'],
    },
    conversations: [
      ['assistant', '你最近拍过哪种画面，会想回看很多次？'],
      ['user', '地铁车窗上的倒影，感觉很像大家都在各自的世界里漂着。'],
      ['assistant', '你会把很普通的场景看出层次，这种观察力挺特别。'],
      ['user', '可能因为我平时做设计，也会习惯看空间和人的关系。'],
      ['assistant', '那你在关系里应该也会更在意相处节奏，而不是表面的热闹。'],
      ['user', '是，我不太喜欢一上来就很用力的交流。'],
    ],
  },
  {
    name: '周周不加班',
    email: 'zhouzhou@demo.local',
    shrimpId: 'zhouzhou',
    gender: 'female',
    city: '杭州',
    occupation: '品牌设计师',
    bio: '喜欢插画、中古店和旅行，表面轻松，其实很看重审美和边界感。',
    interests: ['插画', '中古店', '咖啡', '旅行'],
    socialPreference: 'different',
    avatarId: 'fox',
    summary: '轻松里带标准，既要有趣，也很在意边界和品味。',
    values: ['审美', '边界感', '趣味'],
    worldview: {
      beliefs: ['舒服和有趣要同时存在', '边界感是长期关系前提'],
      relationship_needs: ['不喜欢黏得太紧', '想要自然推进'],
      lifestyle_rhythm: '轻松但有标准',
      conflict_style: '直接点出来',
      confidence: 0.76,
      evidence: ['明确提到边界感', '同时追求轻松和审美'],
    },
    personaCard: {
      expression_rhythm: '轻松但有分寸',
      social_boundaries: '讨厌黏和越界',
      easy_topics: ['插画', '旅行', '店铺气质'],
      impatience_triggers: ['没边界感', '审美太糙'],
      relationship_preferences: '有趣也有分寸的人',
      typical_message_length: 'medium',
      initiative_level: 'medium',
      voice_notes: '轻盈但挑剔',
      decision_style: '喜欢就会推进',
      core_values: ['审美', '边界感', '趣味'],
      emotional_needs: ['需要轻松感', '不喜欢被压迫'],
      lifestyle_rhythm: '轻松但有标准',
      conflict_style: '直接点出来',
      curiosity_scope: '愿意认识新圈层',
      confidence: 0.78,
      evidence: ['提到边界感和生活质感', '喜欢有趣但不油腻的人'],
    },
    conversations: [
      ['assistant', '你最近有没有逛到一家会想一直记住的小店？'],
      ['user', '有，一家中古店，店主把灯打得特别好，进去就会想放慢一点。'],
      ['assistant', '你会被氛围和细节同时打动，这种审美其实挺稳定的。'],
      ['user', '是，我会很在意一个地方是不是有自己的气质。'],
      ['assistant', '那你应该也很看重人有没有边界感和自己的味道。'],
      ['user', '完全是，不然再热闹我也不会想继续来往。'],
    ],
  },
  {
    name: '深蓝',
    email: 'deepblue@demo.local',
    shrimpId: 'deepblue',
    gender: 'male',
    city: '杭州',
    occupation: '算法工程师',
    bio: '喜欢骑行、科幻和桌游，理性但不冷，希望认识认真又不无聊的人。',
    interests: ['骑行', '科幻', '桌游', '咖啡'],
    socialPreference: 'similar',
    avatarId: 'wolf',
    summary: '理性中带趣味，适合和有耐心、有脑洞的人稳定相处。',
    values: ['认真', '逻辑感', '趣味'],
    worldview: {
      beliefs: ['好关系需要稳定投入', '逻辑感和幽默感可以同时存在'],
      relationship_needs: ['喜欢靠谱的人', '不想一直解释自己'],
      lifestyle_rhythm: '规律带弹性',
      conflict_style: '讲清原因',
      confidence: 0.74,
      evidence: ['偏好认真不无聊的人', '兴趣兼具理性和趣味'],
    },
    personaCard: {
      expression_rhythm: '先稳住再展开',
      social_boundaries: '讨厌反复拉扯',
      easy_topics: ['科幻', '桌游', '骑行'],
      impatience_triggers: ['情绪化指责', '无效拉扯'],
      relationship_preferences: '认真又不无聊的人',
      typical_message_length: 'medium',
      initiative_level: 'medium',
      voice_notes: '理性但不硬',
      decision_style: '先讲原因',
      core_values: ['认真', '逻辑感', '趣味'],
      emotional_needs: ['喜欢稳定投入', '讨厌低效摩擦'],
      lifestyle_rhythm: '规律带弹性',
      conflict_style: '讲清原因',
      curiosity_scope: '偏同频但不排外',
      confidence: 0.76,
      evidence: ['反复强调靠谱', '兴趣结构偏理性'],
    },
    conversations: [
      ['assistant', '你会把什么样的人划进“认真但不无聊”这一类？'],
      ['user', '有自己在投入的事，也愿意认真回应别人，但不会太端着。'],
      ['assistant', '所以你想要的是靠谱感和松弛感一起出现。'],
      ['user', '对，只要太飘或者太装，我就会立刻失去兴趣。'],
      ['assistant', '那你应该更适合那种能慢慢聊深、又有点脑洞的人。'],
      ['user', '是，我其实挺吃这种组合的。'],
    ],
  },
  {
    name: '夏眠',
    email: 'xiamian@demo.local',
    shrimpId: 'xiamian',
    gender: 'female',
    city: '北京',
    occupation: '纪录片剪辑',
    bio: '爱电影、散步和旧书店，情绪细腻，但不喜欢过分戏剧化的人。',
    interests: ['电影', '散步', '旧书店', '写作'],
    socialPreference: 'different',
    avatarId: 'rabbit',
    summary: '细腻但不表演，偏好真诚、稳定、有感受力的交流。',
    values: ['真诚', '感受力', '稳定'],
    worldview: {
      beliefs: ['情绪要真实，不要表演', '稳定比瞬间热烈更重要'],
      relationship_needs: ['需要被温和接住', '讨厌过度戏剧化'],
      lifestyle_rhythm: '安静细腻',
      conflict_style: '先避锋再说明',
      confidence: 0.74,
      evidence: ['明确排斥表演感', '喜欢旧书店和散步场景'],
    },
    personaCard: {
      expression_rhythm: '细一点慢一点',
      social_boundaries: '反感情绪表演',
      easy_topics: ['电影', '散步', '写作'],
      impatience_triggers: ['戏剧化表达', '情绪操控'],
      relationship_preferences: '想认识稳定真诚的人',
      typical_message_length: 'medium',
      initiative_level: 'low',
      voice_notes: '温柔但清楚',
      decision_style: '感受先于判断',
      core_values: ['真诚', '感受力', '稳定'],
      emotional_needs: ['需要被温和接住', '想要自然情绪流动'],
      lifestyle_rhythm: '安静细腻',
      conflict_style: '先避锋再说明',
      curiosity_scope: '愿意听不同故事',
      confidence: 0.77,
      evidence: ['喜欢安静的生活场景', '明确拒绝表演感'],
    },
    conversations: [
      ['assistant', '最近有没有哪部片子，让你看完之后想安静一会？'],
      ['user', '有，一部纪录片拍一个小镇的冬天，看完只想去外面走一圈。'],
      ['assistant', '你会被那种克制的情绪打动，而不是大起大落。'],
      ['user', '对，我其实挺怕那种很用力的表达。'],
      ['assistant', '那你在关系里，也更适合真诚、稳定、有感受力的人。'],
      ['user', '完全是，过分戏剧化的人会让我退很快。'],
    ],
  },
  {
    name: '木早',
    email: 'muzao@demo.local',
    shrimpId: 'muzao',
    gender: 'male',
    city: '北京',
    occupation: '研究生',
    bio: '喜欢博物馆、历史和羽毛球，慢热，偏爱踏实、持续、能聊生活的人。',
    interests: ['博物馆', '羽毛球', '历史', '播客'],
    socialPreference: 'similar',
    avatarId: 'bear',
    summary: '慢热、稳定、生活向，适合和踏实的人建立长期关系。',
    values: ['踏实', '持续', '生活感'],
    worldview: {
      beliefs: ['关系靠持续回应，不靠一次热闹', '生活感比标签更重要'],
      relationship_needs: ['想慢慢熟起来', '喜欢靠谱感'],
      lifestyle_rhythm: '稳定推进',
      conflict_style: '讲清问题',
      confidence: 0.72,
      evidence: ['多次提到踏实和持续', '偏好生活感'],
    },
    personaCard: {
      expression_rhythm: '慢热稳一点',
      social_boundaries: '不喜欢太浮',
      easy_topics: ['博物馆', '历史', '日常习惯'],
      impatience_triggers: ['忽冷忽热', '只聊标签'],
      relationship_preferences: '偏爱踏实的人',
      typical_message_length: 'medium',
      initiative_level: 'low',
      voice_notes: '朴实可靠',
      decision_style: '看长期感',
      core_values: ['踏实', '持续', '生活感'],
      emotional_needs: ['喜欢稳定回应', '需要安全感'],
      lifestyle_rhythm: '稳定推进',
      conflict_style: '讲清问题',
      curiosity_scope: '偏好同频相处',
      confidence: 0.74,
      evidence: ['喜欢持续关系', '生活感导向明显'],
    },
    conversations: [
      ['assistant', '你最近一次明显感觉“这就是我喜欢的生活节奏”是什么时候？'],
      ['user', '周末去看博物馆，出来以后打一场球，再找地方坐着聊会儿天。'],
      ['assistant', '你的满足感很具体，也很生活化。'],
      ['user', '对，我其实不太追求刺激，更想要那种能持续的舒服。'],
      ['assistant', '所以你在关系里，应该也会偏向踏实、持续、有日常感的人。'],
      ['user', '是，我会很吃这种靠谱感。'],
    ],
  },
  {
    name: 'Kiki',
    email: 'kiki@demo.local',
    shrimpId: 'kikiwave',
    gender: 'female',
    city: '广州',
    occupation: '新媒体主理人',
    bio: '喜欢音乐节、健身和探店，外向但不浮，希望认识有能量也有分寸的人。',
    interests: ['音乐节', 'vlog', '健身', '探店'],
    socialPreference: 'different',
    avatarId: 'parrot',
    summary: '外向有能量，但筛选标准明确，适合和有活力又有分寸的人相处。',
    values: ['活力', '分寸', '新鲜感'],
    worldview: {
      beliefs: ['能量感要和分寸感一起出现', '新鲜感需要落回真实生活'],
      relationship_needs: ['喜欢被带动', '讨厌过界冒进'],
      lifestyle_rhythm: '明亮外放',
      conflict_style: '当场说开',
      confidence: 0.75,
      evidence: ['同时强调能量和分寸', '兴趣偏外向体验'],
    },
    personaCard: {
      expression_rhythm: '明快外放',
      social_boundaries: '不接受过界冒进',
      easy_topics: ['音乐节', '探店', '健身'],
      impatience_triggers: ['油腻搭讪', '没有分寸'],
      relationship_preferences: '有能量也有分寸的人',
      typical_message_length: 'medium',
      initiative_level: 'high',
      voice_notes: '亮一点但不飘',
      decision_style: '感觉对了就快',
      core_values: ['活力', '分寸', '新鲜感'],
      emotional_needs: ['喜欢积极回应', '想要轻松氛围'],
      lifestyle_rhythm: '明亮外放',
      conflict_style: '当场说开',
      curiosity_scope: '喜欢不同圈层的人',
      confidence: 0.77,
      evidence: ['活力导向明显', '同时强调边界'],
    },
    conversations: [
      ['assistant', '什么样的场子会让你觉得自己一下子活过来了？'],
      ['user', '音乐节吧，尤其是傍晚那种还没完全黑的时候，特别有氛围。'],
      ['assistant', '你很吃现场感和能量感，但应该也不喜欢太乱的社交。'],
      ['user', '对，我喜欢有活力的人，但没分寸我会立刻下头。'],
      ['assistant', '所以你适合的是明亮、积极、但边界感也在线的关系。'],
      ['user', '没错，这两个条件缺一个都不行。'],
    ],
  },
  {
    name: '迟迟',
    email: 'chichi@demo.local',
    shrimpId: 'chichi',
    gender: 'female',
    city: '广州',
    occupation: '甜品师',
    bio: '喜欢烘焙、小动物和治愈系电影，温柔但不想被轻视，偏爱稳定、有礼貌的人。',
    interests: ['烘焙', '散步', '小动物', '治愈系电影'],
    socialPreference: 'similar',
    avatarId: 'cat',
    summary: '温柔里有边界，适合和有礼貌、稳定、细腻的人互相靠近。',
    values: ['礼貌', '温柔', '稳定'],
    worldview: {
      beliefs: ['温柔不等于没有边界', '礼貌和稳定是关系底色'],
      relationship_needs: ['不想被轻视', '喜欢柔和但可靠的互动'],
      lifestyle_rhythm: '慢一点甜一点',
      conflict_style: '先退一步再说',
      confidence: 0.76,
      evidence: ['强调不想被轻视', '偏好温柔稳定'],
    },
    personaCard: {
      expression_rhythm: '柔和但有边界',
      social_boundaries: '不接受轻视和敷衍',
      easy_topics: ['甜品', '小动物', '电影'],
      impatience_triggers: ['不礼貌', '高高在上'],
      relationship_preferences: '偏爱稳定有礼貌的人',
      typical_message_length: 'medium',
      initiative_level: 'medium',
      voice_notes: '柔软但清楚',
      decision_style: '感受稳定后推进',
      core_values: ['礼貌', '温柔', '稳定'],
      emotional_needs: ['需要尊重感', '喜欢柔和回应'],
      lifestyle_rhythm: '慢一点甜一点',
      conflict_style: '先退一步再说',
      curiosity_scope: '偏向温和同频',
      confidence: 0.78,
      evidence: ['温柔但有边界', '强调礼貌感'],
    },
    conversations: [
      ['assistant', '做甜品的时候，你最喜欢哪一个瞬间？'],
      ['user', '刚出炉的时候吧，空气里会有一种很安心的味道。'],
      ['assistant', '你喜欢的是那种具体又温柔的满足感。'],
      ['user', '对，所以我跟人相处也会很在意对方是不是让人舒服。'],
      ['assistant', '舒服对你来说，不只是温柔，还包括礼貌和尊重。'],
      ['user', '是，我可以很温柔，但不想被人轻视。'],
    ],
  },
  {
    name: '阿曜',
    email: 'yaozi@demo.local',
    shrimpId: 'yaozi',
    gender: 'male',
    city: '深圳',
    occupation: '独立开发者',
    bio: '在做自己的产品，喜欢跑步和播客，希望认识思路清楚、也愿意行动的人。',
    interests: ['产品', '跑步', '播客', '创业'],
    socialPreference: 'different',
    avatarId: 'dolphin',
    summary: '目标感强，但不想只聊效率，适合和有行动力、有自己世界的人交流。',
    values: ['行动力', '清晰度', '成长'],
    worldview: {
      beliefs: ['想法要能落地才有意思', '交流最好能彼此推动'],
      relationship_needs: ['喜欢清楚的人', '不想长期空转'],
      lifestyle_rhythm: '高推进感',
      conflict_style: '直接对问题',
      confidence: 0.79,
      evidence: ['强调行动和推进', '对清晰度有明显偏好'],
    },
    personaCard: {
      expression_rhythm: '快一点落地',
      social_boundaries: '讨厌长期空转',
      easy_topics: ['产品', '跑步', '创业'],
      impatience_triggers: ['没有重点', '只说不做'],
      relationship_preferences: '喜欢行动力强的人',
      typical_message_length: 'medium',
      initiative_level: 'high',
      voice_notes: '干脆清楚',
      decision_style: '看执行力',
      core_values: ['行动力', '清晰度', '成长'],
      emotional_needs: ['喜欢被理解目标感', '也需要轻松片刻'],
      lifestyle_rhythm: '高推进感',
      conflict_style: '直接对问题',
      curiosity_scope: '喜欢不同领域的人',
      confidence: 0.8,
      evidence: ['产品和创业导向强', '多次强调推进'],
    },
    conversations: [
      ['assistant', '你最近最有成就感的一次推进是什么？'],
      ['user', '把一个一直卡着的功能终于上线了，虽然只有几个用户用，但感觉很值。'],
      ['assistant', '你对“被真正用起来”这件事挺有执念。'],
      ['user', '对，我其实不太喜欢空谈，还是想做出点东西来。'],
      ['assistant', '那你在关系里，应该也会偏向思路清楚、愿意行动的人。'],
      ['user', '是，不过如果对方有自己的世界，我也会很感兴趣。'],
    ],
  },
  {
    name: '星川',
    email: 'xingchuan@demo.local',
    shrimpId: 'xingchuan',
    gender: 'male',
    city: '深圳',
    occupation: '游戏策划',
    bio: '喜欢游戏设计、配乐和深夜电台，脑洞大但不想只停留在浅层玩笑。',
    interests: ['二次元', '配乐', '游戏设计', '深夜电台'],
    socialPreference: 'different',
    avatarId: 'octopus',
    summary: '有想象力，但也想被认真理解，适合和有表达欲、能聊深的人来往。',
    values: ['想象力', '认真理解', '表达欲'],
    worldview: {
      beliefs: ['有趣和认真不冲突', '被理解比被迎合重要'],
      relationship_needs: ['想聊深一点', '不想只有表面梗'],
      lifestyle_rhythm: '夜晚打开型',
      conflict_style: '会先讲感受',
      confidence: 0.75,
      evidence: ['强调不想只停留在浅层玩笑', '偏好深夜电台和配乐'],
    },
    personaCard: {
      expression_rhythm: '有梗也有深度',
      social_boundaries: '不想只停留在表面',
      easy_topics: ['游戏设计', '配乐', '深夜话题'],
      impatience_triggers: ['一直打哈哈', '聊不深入'],
      relationship_preferences: '喜欢有表达欲的人',
      typical_message_length: 'medium',
      initiative_level: 'medium',
      voice_notes: '脑洞里带认真',
      decision_style: '聊深后判断',
      core_values: ['想象力', '认真理解', '表达欲'],
      emotional_needs: ['想被认真理解', '喜欢有回应的脑洞'],
      lifestyle_rhythm: '夜晚打开型',
      conflict_style: '会先讲感受',
      curiosity_scope: '喜欢不同风格的人',
      confidence: 0.78,
      evidence: ['脑洞和深聊并重', '明确排斥浅层玩笑'],
    },
    conversations: [
      ['assistant', '你最容易在哪种时刻突然冒出很多想法？'],
      ['user', '大半夜听配乐的时候，会突然想到某个游戏场景该怎么做。'],
      ['assistant', '你的脑洞像是在安静的时候才真正打开。'],
      ['user', '对，但我不太喜欢别人只把它当玩笑听过去。'],
      ['assistant', '所以你想要的是能接住你的脑洞，也愿意认真聊的人。'],
      ['user', '没错，我其实很在意有没有被真正理解。'],
    ],
  },
];

const ZY_PROFILE = {
  bio: '喜欢产品、运动和有想法的聊天，希望认识真诚、清晰、愿意认真回应的人。',
  interests: ['产品', '运动', '播客', '城市观察'],
  socialPreference: 'different',
  gender: 'male',
  city: '上海',
  occupation: '独立开发',
  avatarId: 'seal',
  summary: '目标感和生活感并存，适合和有表达欲、也愿意落到真实日常的人建立连接。',
  values: ['真诚回应', '行动力', '清晰感'],
  worldview: {
    beliefs: ['关系要有真实反馈，不想空转', '想法和行动最好能彼此推动'],
    relationship_needs: ['喜欢被认真接住', '不喜欢长期敷衍'],
    lifestyle_rhythm: '稳里带推进',
    conflict_style: '先说重点再谈感受',
    confidence: 0.78,
    evidence: ['偏好产品和生活感并存的交流', '对清晰回应有明确偏好'],
  },
  personaCard: {
    expression_rhythm: '先落点再展开',
    social_boundaries: '不喜欢长期敷衍',
    easy_topics: ['产品', '城市观察', '运动'],
    impatience_triggers: ['空转拉扯', '只说不落点'],
    relationship_preferences: '真诚清晰的人',
    typical_message_length: 'medium',
    initiative_level: 'medium',
    voice_notes: '直接但不生硬',
    decision_style: '先看回应质量',
    core_values: ['真诚回应', '行动力', '清晰感'],
    emotional_needs: ['喜欢被认真接住', '也需要轻松感'],
    lifestyle_rhythm: '稳里带推进',
    conflict_style: '先说重点再谈感受',
    curiosity_scope: '愿意认识不同圈层的人',
    confidence: 0.8,
    evidence: ['偏好有内容的对话', '关注回应质量'],
  },
  conversations: [
    ['assistant', '你最近有没有哪件事，会让你觉得“这段时间没白忙”？'],
    ['user', '把一个一直想做的小功能做出来了，虽然不大，但终于从想法变成真的了。'],
    ['assistant', '你会被“落地”这件事打动，不只是停在想法里。'],
    ['user', '对，我其实挺怕那种一直聊概念、最后什么都没有发生的状态。'],
    ['assistant', '那你在关系里应该也会更喜欢真诚、清晰、有反馈的人。'],
    ['user', '是，只要对方愿意认真回应，我就会很愿意继续。'],
  ],
};

const targetDbPath = process.env.FRIENDSHRIMP_DB_PATH || 'friendshrimp.db';
process.env.FRIENDSHRIMP_DB_PATH = targetDbPath;

const [{ default: db, ensureUniquePublicId }, { default: validateAvatar }, { DEFAULT_MATCHING_SYSTEM_CONFIG }] = await Promise.all([
  import('../db.js'),
  import('../services/animalAvatar.js').then((mod) => ({ default: mod.validateAnimalAvatarId })),
  import('../services/matchingSystem.js'),
]);

const passwordHash = bcrypt.hashSync('123456', 10);

function buildTraits(seed) {
  return {
    openness: 0.72,
    conscientiousness: 0.68,
    extraversion: seed.socialPreference === 'different' ? 0.62 : 0.48,
    agreeableness: 0.74,
    neuroticism: 0.34,
    mbti: '',
    summary: seed.summary,
    values: seed.values,
    conversation_openers: seed.interests.slice(0, 3),
  };
}

function upsertAgentState(userId, seed, learningProgress = 76) {
  const traits = buildTraits(seed);
  db.prepare(
    `INSERT INTO ai_agents
     (user_id, personality_traits, communication_style, learning_progress, progress_dimensions, persona_card, matching_readiness, relational_profile, matching_triggered_at, persona_refreshed_at, readiness_refreshed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       personality_traits = excluded.personality_traits,
       communication_style = excluded.communication_style,
       learning_progress = excluded.learning_progress,
       progress_dimensions = excluded.progress_dimensions,
       persona_card = excluded.persona_card,
       matching_readiness = excluded.matching_readiness,
       relational_profile = excluded.relational_profile,
       matching_triggered_at = NULL,
       persona_refreshed_at = datetime('now'),
       readiness_refreshed_at = datetime('now')`
  ).run(
    userId,
    JSON.stringify(traits),
    JSON.stringify({ formality: 0.46, directness: 0.58, emotionality: 0.57 }),
    learningProgress,
    JSON.stringify([
      { key: 'identity', score: 78 },
      { key: 'interests', score: 84 },
      { key: 'boundaries', score: 72 },
      { key: 'relationship', score: 74 },
    ]),
    JSON.stringify(seed.personaCard),
    JSON.stringify({
      score: 82,
      should_start_matching: true,
      known_strengths: seed.values.slice(0, 3),
      missing_signals: [],
      reason: '画像已足够支持虾对试聊',
    }),
    JSON.stringify(seed.worldview)
  );
}

function seedConversations(userId, conversations = []) {
  conversations.forEach(([role, content]) => {
    db.prepare('INSERT INTO conversations (user_id, role, content) VALUES (?, ?, ?)').run(userId, role, content);
  });
}

const keptUsers = db
  .prepare(
    "SELECT id, name, email, is_admin FROM users WHERE lower(name) = 'admin' OR lower(name) = 'zy' OR lower(email) = '2959985720@qq.com'"
  )
  .all();
const keepUserIds = keptUsers.map((row) => row.id);
const zyUser = keptUsers.find((row) => String(row.name || '').toLowerCase() === 'zy' || String(row.email || '').toLowerCase() === '2959985720@qq.com');

const removableUserIds = db
  .prepare(`SELECT id FROM users WHERE id NOT IN (${keepUserIds.map(() => '?').join(',') || '0'})`)
  .all(...keepUserIds)
  .map((row) => row.id);

const transaction = db.transaction(() => {
  db.prepare('DELETE FROM direct_messages').run();
  db.prepare('DELETE FROM agent_conversations').run();
  db.prepare('DELETE FROM agent_match_turns').run();
  db.prepare('DELETE FROM matches').run();
  db.prepare('DELETE FROM conversations').run();
  db.prepare('DELETE FROM ai_usage_logs').run();
  db.prepare('DELETE FROM ai_audit_logs').run();
  db.prepare("DELETE FROM app_settings WHERE key = 'matching_system_runtime'").run();
  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('matching_system_config', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(JSON.stringify(DEFAULT_MATCHING_SYSTEM_CONFIG));

  if (removableUserIds.length) {
    const placeholders = removableUserIds.map(() => '?').join(',');
    db.prepare(`DELETE FROM ai_agents WHERE user_id IN (${placeholders})`).run(...removableUserIds);
    db.prepare(`DELETE FROM users WHERE id IN (${placeholders})`).run(...removableUserIds);
  }

  keepUserIds.forEach((userId) => {
    db.prepare('INSERT OR IGNORE INTO ai_agents (user_id) VALUES (?)').run(userId);
    db.prepare(
      `UPDATE ai_agents
       SET personality_traits = '{}',
           communication_style = '{"formality":0.5,"directness":0.5,"emotionality":0.5}',
           learning_progress = 0,
           progress_dimensions = '[]',
           persona_card = '{}',
           matching_readiness = '{}',
           relational_profile = '{}',
           matching_triggered_at = NULL,
           persona_refreshed_at = NULL,
           readiness_refreshed_at = NULL
       WHERE user_id = ?`
    ).run(userId);

    db.prepare(
      `UPDATE users
       SET bio = '',
           interests = '[]',
           city = '',
           occupation = '',
           gender = '',
           password_hash = ?,
           allow_matching = 1,
           avatar_id = CASE WHEN is_admin = 1 THEN avatar_id ELSE '' END,
           avatar_source = CASE WHEN is_admin = 1 THEN avatar_source ELSE 'ai' END,
           bio_mode = 'manual',
           city_mode = 'manual',
           occupation_mode = 'manual'
       WHERE id = ?`
    ).run(passwordHash, userId);
  });

  if (zyUser) {
    const zyAvatarId = validateAvatar(ZY_PROFILE.avatarId) ? ZY_PROFILE.avatarId : '';
    db.prepare(
      `UPDATE users
       SET bio = ?,
           interests = ?,
           social_preference = ?,
           gender = ?,
           city = ?,
           occupation = ?,
           allow_matching = 1,
           avatar_id = ?,
           avatar_source = 'manual',
           bio_mode = 'manual',
           city_mode = 'manual',
           occupation_mode = 'manual'
       WHERE id = ?`
    ).run(
      ZY_PROFILE.bio,
      JSON.stringify(ZY_PROFILE.interests),
      ZY_PROFILE.socialPreference,
      ZY_PROFILE.gender,
      ZY_PROFILE.city,
      ZY_PROFILE.occupation,
      zyAvatarId,
      zyUser.id
    );
    upsertAgentState(zyUser.id, ZY_PROFILE, 78);
    seedConversations(zyUser.id, ZY_PROFILE.conversations);
  }

  DEMO_USERS.forEach((user) => {
    const avatarId = validateAvatar(user.avatarId) ? user.avatarId : '';
    const result = db.prepare(
      `INSERT INTO users
       (name, email, password_hash, bio, interests, social_preference, created_at, gender, public_id, shrimp_id, shrimp_id_updated_at, city, occupation, allow_matching, avatar_id, avatar_source, bio_mode, city_mode, occupation_mode)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, ?, ?, 1, ?, 'manual', 'manual', 'manual', 'manual')`
    ).run(
      user.name,
      user.email,
      passwordHash,
      user.bio,
      JSON.stringify(user.interests),
      user.socialPreference,
      user.gender,
      ensureUniquePublicId(),
      user.shrimpId,
      new Date().toISOString(),
      user.city,
      user.occupation,
      avatarId
    );

    const userId = result.lastInsertRowid;
    upsertAgentState(userId, user);
    seedConversations(userId, user.conversations);
  });
});

transaction();

console.log(
  JSON.stringify(
    {
      ok: true,
      db: targetDbPath,
      keptUsers: keepUserIds.length,
      createdDemoUsers: DEMO_USERS.length,
    },
    null,
    2
  )
);
