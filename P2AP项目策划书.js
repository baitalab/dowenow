import fs from "fs";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageBreak, PageNumber, LevelFormat
} from "docx";

// ========== 配色 ==========
const COLOR = {
  primary: "1A5276",
  accent: "2E86C1",
  light: "D6EAF8",
  dark: "0B3D5B",
  text: "2C3E50",
  gray: "7F8C8D",
  white: "FFFFFF",
  tableBorder: "BDC3C7",
  tableHeader: "1A5276",
  tableStripe: "EBF5FB",
};

// ========== 工具函数 ==========
const border = { style: BorderStyle.SINGLE, size: 1, color: COLOR.tableBorder };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 60, bottom: 60, left: 100, right: 100 };

function heading1(text) {
  return new Paragraph({
    spacing: { before: 360, after: 200 },
    children: [
      new TextRun({ text, bold: true, size: 32, font: "Microsoft YaHei", color: COLOR.primary }),
    ],
  });
}

function heading2(text) {
  return new Paragraph({
    spacing: { before: 280, after: 160 },
    children: [
      new TextRun({ text, bold: true, size: 26, font: "Microsoft YaHei", color: COLOR.accent }),
    ],
  });
}

function heading3(text) {
  return new Paragraph({
    spacing: { before: 200, after: 120 },
    children: [
      new TextRun({ text, bold: true, size: 24, font: "Microsoft YaHei", color: COLOR.dark }),
    ],
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    indent: opts.indent !== false ? { firstLine: 480 } : undefined,
    alignment: opts.align || AlignmentType.JUSTIFIED,
    children: [
      new TextRun({ text, size: 22, font: "Microsoft YaHei", color: COLOR.text, ...opts.run }),
    ],
  });
}

function multiRunPara(runs, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    indent: opts.indent !== false ? { firstLine: 480 } : undefined,
    alignment: opts.align || AlignmentType.JUSTIFIED,
    children: runs.map(r =>
      new TextRun({ size: 22, font: "Microsoft YaHei", color: COLOR.text, ...r })
    ),
  });
}

function bulletItem(text, opts = {}) {
  return new Paragraph({
    numbering: { reference: "bullets", level: opts.level || 0 },
    spacing: { after: 80, line: 340 },
    children: [
      new TextRun({ text, size: 22, font: "Microsoft YaHei", color: COLOR.text }),
    ],
  });
}

function headerCell(text, width) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: { fill: COLOR.tableHeader, type: ShadingType.CLEAR },
    margins: cellMargins,
    verticalAlign: "center",
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, size: 20, font: "Microsoft YaHei", color: COLOR.white })] })],
  });
}

function dataCell(text, width, opts = {}) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: opts.shading ? { fill: COLOR.tableStripe, type: ShadingType.CLEAR } : undefined,
    margins: cellMargins,
    verticalAlign: "center",
    children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text, size: 20, font: "Microsoft YaHei", color: COLOR.text })] })],
  });
}

function emptyLine() {
  return new Paragraph({ spacing: { after: 80 }, children: [] });
}

function divider() {
  return new Paragraph({
    spacing: { before: 200, after: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: COLOR.light, space: 1 } },
    children: [],
  });
}

// ========== 文档内容 ==========
const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } },
        ],
      },
    ],
  },
  styles: {
    default: {
      document: { run: { font: "Microsoft YaHei", size: 22, color: COLOR.text } },
    },
  },
  sections: [
    // ==================== 封面 ====================
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      children: [
        emptyLine(), emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: "P2AP", size: 72, bold: true, font: "Microsoft YaHei", color: COLOR.primary })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: `双向对等AI代理社交范式研究与应用`, size: 36, font: "Microsoft YaHei", color: COLOR.dark })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent, space: 8 } },
          children: [new TextRun({ text: `项 目 策 划 书`, size: 30, font: "Microsoft YaHei", color: COLOR.accent })],
        }),
        emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: "Person  -  AI Agent  -  AI Agent  -  Person", size: 24, font: "Microsoft YaHei", color: COLOR.gray, italics: true })],
        }),
        emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: `本次展示应用：虾聊（FriendShrimp）智能社交匹配平台`, size: 22, font: "Microsoft YaHei", color: COLOR.text })],
        }),
        emptyLine(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: `2026年4月`, size: 22, font: "Microsoft YaHei", color: COLOR.gray })],
        }),
      ],
    },

    // ==================== 目录页 ====================
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: `P2AP | 项目策划书`, size: 18, font: "Microsoft YaHei", color: COLOR.gray, italics: true })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "- ", size: 18, color: COLOR.gray }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: COLOR.gray }), new TextRun({ text: " -", size: 18, color: COLOR.gray })],
          })],
        }),
      },
      children: [
        heading1(`目  录`),
        emptyLine(),
        para(`一、项目概述 ............................................................. 3`, { indent: false }),
        para(`二、P2AP范式理论框架 ................................................ 3`, { indent: false }),
        para(`三、核心算法：虾跳心跳调度引擎 ................................ 5`, { indent: false }),
        para(`四、技术架构与系统设计 ............................................. 7`, { indent: false }),
        para(`五、验证应用：虾聊（FriendShrimp） ........................... 8`, { indent: false }),
        para(`六、创新意义 ............................................................. 9`, { indent: false }),
        para(`七、社会价值 ............................................................. 10`, { indent: false }),
        para(`八、化工领域应用拓展 ................................................ 10`, { indent: false }),
        para(`九、团队协作 ............................................................. 11`, { indent: false }),
        para(`十、发展前景与商业化路径 ......................................... 11`, { indent: false }),
      ],
    },

    // ==================== 正文 ====================
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: `P2AP | 项目策划书`, size: 18, font: "Microsoft YaHei", color: COLOR.gray, italics: true })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "- ", size: 18, color: COLOR.gray }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: COLOR.gray }), new TextRun({ text: " -", size: 18, color: COLOR.gray })],
          })],
        }),
      },
      children: [
        // ===================== 一、项目概述 =====================
        heading1(`一、项目概述`),

        heading2(`1.1 项目背景`),
        para(`当代社交产品历经三次迭代——面对面直连、平台中介推荐、AI辅助筛选——但其底层结构始终未变：社交探索的成本与风险由用户自身承担。用户需要主动展示自我、筛选对方、承受拒绝，形成了《社交疲劳》与《无效社交》的双重困境。据中国社科院调查，超过60%的Z世代年轻人自述存在不同程度的社交恐惧。与此同时，大语言模型在对话理解、角色扮演和语义推理方面取得突破性进展，为构建能够深度理解人类并代表人类进行社交探索的AI代理提供了技术基础。`),

        heading2(`1.2 项目定位`),
        para(`本项目提出并实现了一种全新的人际社交交互范式——P2AP（Person-to-AI-to-Person，人-AI代理-人）双向对等模式。P2AP不是一款社交应用，而是一种通用的社交交互协议，可迁移至任意需要人际连接的场景。为验证该范式的可行性与有效性，我们以最复杂的一般社交场景为切入点，开发了\`虾聊（FriendShrimp）\`应用原型，完整实现了P2AP全链路闭环。`),

        heading2(`1.3 核心理念`),
        multiRunPara([
          { text: `P2AP的核心主张是：` },
          { text: `不让人硬碰硬社交，先让AI帮你探路。`, bold: true },
          { text: `每位用户拥有一个通过长期自然对话深度学习其性格、边界和偏好的AI代理；当AI充分理解用户后，双方的AI代理作为对等主体自主展开多轮策略性试探对话；仅当双方代理均判定连接有价值且双方用户均接受邀请时，才开启真人通道。人不再是社交试错的承受者，而是最终决策的裁判。` },
        ]),

        divider(),

        // ===================== 二、P2AP范式理论框架 =====================
        heading1(`二、P2AP范式理论框架`),

        heading2(`2.1 理论基础`),
        para(`P2AP范式的提出基于两项经典社交心理学理论的融合与突破：`),
        multiRunPara([
          { text: `自我披露理论（Jourard, 1971）`, bold: true },
          { text: `指出人际关系的深度与自我披露的广度和深度正相关，但过早或过度的自我披露会导致关系破裂。P2AP通过AI代理实现渐进式信息披露，在不暴露用户真实身份的前提下完成兼容性探索。` },
        ]),
        multiRunPara([
          { text: `不确定性降低理论（Berger & Calabrese, 1975）`, bold: true },
          { text: `认为人际交往初期的核心动机是降低对对方的不确定性。传统模式下，降低不确定性的代价是大量的时间投入和情感冒险。P2AP将这一过程委托给AI代理，用户零成本获取高质量的兼容性信息。` },
        ]),

        heading2(`2.2 范式对比`),
        para(`P2AP是社交交互的第四范式，与前三代模式存在结构性差异：`, { indent: false }),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [1800, 1800, 1800, 1800, 1826],
          rows: [
            new TableRow({ children: [
              headerCell(`维度`, 1800), headerCell(`面对面社交`, 1800), headerCell(`平台推荐`, 1800), headerCell(`AI辅助`, 1800), headerCell("P2AP", 1826),
            ]}),
            new TableRow({ children: [
              dataCell(`交互模式`, 1800), dataCell("P2P", 1800), dataCell("P2Platform2P", 1800), dataCell("P2(AI)P", 1800), dataCell("P-AI-AI-P", 1826),
            ]}),
            new TableRow({ children: [
              dataCell(`探索成本`, 1800, {shading:true}), dataCell(`人承担`, 1800, {shading:true}), dataCell(`人+算法`, 1800, {shading:true}), dataCell(`人（AI建议）`, 1800, {shading:true}), dataCell(`AI代理承担`, 1826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`信息基础`, 1800), dataCell(`直觉印象`, 1800), dataCell(`浅层标签`, 1800), dataCell(`行为数据`, 1800), dataCell(`深层人格画像`, 1826),
            ]}),
            new TableRow({ children: [
              dataCell(`决策权归属`, 1800, {shading:true}), dataCell(`人`, 1800, {shading:true}), dataCell(`平台+人`, 1800, {shading:true}), dataCell(`人（受引导）`, 1800, {shading:true}), dataCell(`人（知情决策）`, 1826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`隐私保护`, 1800), dataCell(`无`, 1800), dataCell(`规则约束`, 1800), dataCell(`规则约束`, 1800), dataCell(`架构隔离`, 1826),
            ]}),
          ],
        }),

        heading2(`2.3 P2AP四大核心要素`),
        multiRunPara([
          { text: `深度学习：`, bold: true },
          { text: `AI代理通过自然对话（非问卷）持续学习用户的性格特征、沟通风格、兴趣偏好和社交边界，构建包含大五人格、MBTI、表达节奏、急躁触发点等精细维度的多维人格画像卡。` },
        ]),
        multiRunPara([
          { text: `对等代理：`, bold: true },
          { text: `双方AI代理作为平等主体自主交互，不存在主从关系。每个代理忠实代表其所属用户的真实偏好，代理间的对话是两个独立意志的协商过程。` },
        ]),
        multiRunPara([
          { text: `策略对话：`, bold: true },
          { text: `代理对话不是信息搬运，而是包含意图推理、话题探测、边界试探和兼容性评估的策略行为，如同两个了解各自委托人的社交经纪人在进行深度谈判。` },
        ]),
        multiRunPara([
          { text: `双向确认：`, bold: true },
          { text: `AI代理完成评估后，最终连接决策权完全归人所有。任何一方拒绝，连接即不成立。技术服务于人的自主权，而非替代人的判断。` },
        ]),

        heading2(`2.4 P2AP交互流程`),
        para(`完整的P2AP交互分为五个阶段：`),
        bulletItem(`注册与身份建立：用户创建账户，获得唯一标识（公开ID与自定义虾号）`),
        bulletItem(`AI深度学习阶段：用户与专属AI伙伴自然对话，系统每3-6轮自动提取人格特征、更新画像卡、评估就绪度`),
        bulletItem(`代理探索阶段：就绪度达到阈值（58%）后，AI代理进入匹配池，由虾跳心跳调度引擎驱动代理间多轮策略对话`),
        bulletItem(`双向确认阶段：当代理对话达到目标轮次且亲和度超过阈值时，向双方用户发出邀请，双方均接受后连接建立`),
        bulletItem(`真人连接阶段：开启人对人直接对话通道，用户可查看代理对话记录作为破冰参考`),

        divider(),

        // ===================== 三、核心算法 =====================
        heading1(`三、核心算法：虾跳心跳调度引擎`),

        para(`虾跳心跳调度引擎（Shrimp-Jump Heartbeat Scheduler）是P2AP范式的技术核心，负责驱动AI代理间的策略对话、实时评估匹配质量、动态调整对话节奏，并最终做出连接或终止决策。该引擎以\`心跳\`为基本时钟周期运行，每次心跳处理一批就绪的匹配对。`),

        heading2(`3.1 就绪度评估模型`),
        para(`用户进入匹配池的前提是AI代理对其具备足够的理解深度。系统从五个维度评估就绪度：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [2000, 2500, 1526, 3000],
          rows: [
            new TableRow({ children: [
              headerCell(`评估维度`, 2000), headerCell(`信号来源`, 2500), headerCell(`权重`, 1526), headerCell(`说明`, 3000),
            ]}),
            new TableRow({ children: [
              dataCell(`身份信息`, 2000), dataCell(`城市、职业`, 2500), dataCell(`+22分`, 1526), dataCell(`城市+12, 职业+10`, 3000),
            ]}),
            new TableRow({ children: [
              dataCell(`兴趣图谱`, 2000, {shading:true}), dataCell(`提取的兴趣标签`, 2500, {shading:true}), dataCell(`+18分`, 1526, {shading:true}), dataCell(`3个以上兴趣标签触发`, 3000, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`表达与边界`, 2000), dataCell(`人格画像卡`, 2500), dataCell(`+20分`, 1526), dataCell(`表达节奏+社交边界完整`, 3000),
            ]}),
            new TableRow({ children: [
              dataCell(`关系偏好`, 2000, {shading:true}), dataCell(`社交偏好设置`, 2500, {shading:true}), dataCell(`+16分`, 1526, {shading:true}), dataCell(`相似/互补偏好已表达`, 3000, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`对话深度`, 2000), dataCell(`历史消息数`, 2500), dataCell(`+16分(上限)`, 1526), dataCell(`每条消息+3分，上限16`, 3000),
            ]}),
          ],
        }),
        emptyLine(),
        multiRunPara([
          { text: `就绪阈值：`, bold: true },
          { text: `总分 >= 58 且缺失信号 <= 2 时，代理标记为\`可出发\`状态，进入匹配候选池。` },
        ]),

        heading2(`3.2 候选发现与初筛评分`),
        para(`当代理进入匹配池后，系统通过多维启发式评分选取候选对象（每周期最多评分8名候选人）：`),
        bulletItem(`基础分：30分`),
        bulletItem(`共同兴趣：每个匹配兴趣 +12分`),
        bulletItem(`同城加成：+16分`),
        bulletItem(`社交偏好对齐：+8分（同偏好）或 +6分（互补偏好）`),
        bulletItem(`主动性互补：差异大 +10分，相同 +5分`),
        bulletItem(`话题/价值观重叠：话题 +6/个（上限3），价值观 +10/个（上限2）`),
        bulletItem(`饥饿加成：无匹配用户额外 +16~+18分，鼓励新用户优先匹配`),
        para(`启发式评分占70%权重，AI深度评分占30%权重，综合得分决定是否创建匹配对。`),

        heading2(`3.3 虾跳心跳机制`),
        para(`虾跳（Shrimp Jump）是本引擎最核心的创新机制。每个匹配对拥有独立的\`心跳间隔\`，系统根据对话质量动态调整下一次心跳的等待时间：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [2200, 3000, 3826],
          rows: [
            new TableRow({ children: [
              headerCell(`调节因子`, 2200), headerCell(`计算逻辑`, 3000), headerCell(`设计意图`, 3826),
            ]}),
            new TableRow({ children: [
              dataCell(`轮次爬坡`, 2200), dataCell(`1-3轮: +0s, 4-6轮: +4s, 7+轮: +8s`, 3000), dataCell(`前期快速试探，后期放慢节奏`, 3826),
            ]}),
            new TableRow({ children: [
              dataCell(`趋势惩罚`, 2200, {shading:true}), dataCell(`上升: -3s, 平稳: +1s, 下降: +5s`, 3000, {shading:true}), dataCell(`好的对话加速推进，差的对话自然减速`, 3826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`疲劳惩罚`, 2200), dataCell("fatigue_signal / 20", 3000), dataCell(`防止代理对话陷入无意义循环`, 3826),
            ]}),
            new TableRow({ children: [
              dataCell(`边界惩罚`, 2200, {shading:true}), dataCell(`每个边界标志 +3s（上限+8s）`, 3000, {shading:true}), dataCell(`触碰敏感话题时自动减速保护`, 3826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`质量惩罚`, 2200), dataCell("(70 - affinity) / 5", 3000), dataCell(`低亲和度匹配自然降低优先级`, 3826),
            ]}),
            new TableRow({ children: [
              dataCell(`负载惩罚`, 2200, {shading:true}), dataCell(`基于活跃匹配数/就绪用户数`, 3000, {shading:true}), dataCell(`系统高负载时自动降速，保护资源`, 3826, {shading:true}),
            ]}),
          ],
        }),
        emptyLine(),
        multiRunPara([
          { text: `虾跳区间：`, bold: true },
          { text: `最终心跳间隔被夹紧在 [1秒, 30秒] 范围内，管理后台可按场景进行策略配置。当虾跳达到上限30秒，系统自动触发最终决策——这意味着对话质量已不足以支撑继续探索。这一机制实现了\`好的匹配快速推进，差的匹配自然淘汰\`的自适应节奏控制。` },
        ]),

        heading2(`3.4 多维热力评估体系`),
        para(`每轮代理对话生成六个独立维度的实时评估，拒绝用单一数字定义两个人是否合适：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [2000, 1200, 5826],
          rows: [
            new TableRow({ children: [
              headerCell(`评估维度`, 2000), headerCell(`范围`, 1200), headerCell(`含义与作用`, 5826),
            ]}),
            new TableRow({ children: [
              dataCell(`亲和度信号 affinity_signal`, 2000), dataCell("0-100", 1200), dataCell(`整体兼容性的核心指标，综合反映双方的互动质量`, 5826),
            ]}),
            new TableRow({ children: [
              dataCell(`价值观契合度 value_alignment`, 2000, {shading:true}), dataCell("0-100", 1200, {shading:true}), dataCell(`双方在核心价值观层面的一致程度`, 5826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`生活方式匹配度 lifestyle_alignment`, 2000), dataCell("0-100", 1200), dataCell(`日常节奏、生活习惯的协调程度`, 5826),
            ]}),
            new TableRow({ children: [
              dataCell(`话题深度 topic_depth`, 2000, {shading:true}), dataCell("0-100", 1200, {shading:true}), dataCell(`对话是否在有实质性内容的层面展开`, 5826, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`疲劳信号 fatigue_signal`, 2000), dataCell("0-100", 1200), dataCell(`对话是否出现重复、敷衍或能量衰减`, 5826),
            ]}),
            new TableRow({ children: [
              dataCell(`未来意愿 future_intent`, 2000, {shading:true}), dataCell("0-100", 1200, {shading:true}), dataCell(`代理对继续深入交流的意愿程度`, 5826, {shading:true}),
            ]}),
          ],
        }),
        emptyLine(),
        para(`系统保留每个维度最近6轮的历史数据用于趋势分析，同时维护话题列表（上限8个）、边界标志列表（上限6个）和双方主导权记录，为后续决策提供丰富的上下文。`),

        heading2(`3.5 延续性评估与早停机制`),
        para(`系统每2轮对话执行一次延续性评估，判断匹配是否值得继续：`),
        bulletItem(`延续评分（continue_score）：综合多维热力指标计算0-100分`),
        bulletItem(`趋势判断：上升（up）/ 平稳（flat）/ 下降（down）`),
        bulletItem(`决策输出：继续（continue）/ 终止（stop）`),
        para(`早停条件（满足任一即终止匹配）：`),
        bulletItem(`轮次 >= 4 且 continue_score <= 34 且最近评估为stop`),
        bulletItem(`轮次 >= 4 且最近2次评估均为stop或down`),
        para(`早停机制避免了低质量匹配浪费系统资源，使引擎能将算力集中在高潜力匹配对上。`),

        heading2(`3.6 最终决策机制`),
        para(`当匹配达到以下条件之一时，触发最终决策：`),
        bulletItem(`代理对话轮次 >= 10轮（目标轮次）`),
        bulletItem(`虾跳间隔达到上限30秒 且 轮次 >= 8轮`),
        para(`最终决策综合评估以下指标，计算邀请分数：`),
        multiRunPara([
          { text: "invite_score = (readiness + affinity_score + continue_score) / 3" },
        ], { indent: false }),
        emptyLine(),
        para(`连接邀请的必要条件（全部满足）：`),
        bulletItem(`双方代理均有过主导轮次（both_led = true）`),
        bulletItem(`开放话题数 >= 2个`),
        bulletItem(`无边界冲突标志`),
        bulletItem(`邀请分数 >= 72分`),
        para(`自动拒绝条件：虾跳达到上限30秒且亲和度 < 62分。`),
        para(`这一多条件联合决策机制确保了只有真正具备深度兼容性的匹配才会进入用户视野，从源头保障了社交连接的质量。`),

        heading2(`3.7 主动性轮转机制`),
        para(`代理对话中，谁来主导每一轮的话题推进由主动性权重决定：`),
        bulletItem(`高主动性：权重3，中主动性：权重2，低主动性：权重1`),
        bulletItem(`权重相同时：A/B交替主导（奇数轮A，偶数轮B）`),
        bulletItem(`权重差 >= 2：4轮一个周期，高权重方主导更多轮次`),
        bulletItem(`权重差 = 1：3轮一个周期，高权重方主导2轮`),
        para(`这一机制确保了代理对话的节奏符合用户真实的社交风格——主动性高的用户的代理更积极推进话题，主动性低的用户的代理更多顺势回应，还原真实的人际互动模式。`),

        divider(),

        // ===================== 四、技术架构 =====================
        heading1(`四、技术架构与系统设计`),

        heading2(`4.1 系统架构`),
        para(`系统采用前后端分离的全栈架构，分为四层：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [1800, 3200, 4026],
          rows: [
            new TableRow({ children: [
              headerCell(`层级`, 1800), headerCell(`技术选型`, 3200), headerCell(`职责`, 4026),
            ]}),
            new TableRow({ children: [
              dataCell(`表现层`, 1800), dataCell("React 18 + Material UI 5", 3200), dataCell(`用户界面、交互逻辑、状态管理（Redux Toolkit）`, 4026),
            ]}),
            new TableRow({ children: [
              dataCell(`服务层`, 1800, {shading:true}), dataCell("Node.js + Express", 3200, {shading:true}), dataCell(`RESTful API、JWT认证、路由分发`, 4026, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`引擎层`, 1800), dataCell(`虾跳心跳调度引擎`, 3200), dataCell(`匹配调度、代理对话、热力评估、决策逻辑`, 4026),
            ]}),
            new TableRow({ children: [
              dataCell(`数据层`, 1800, {shading:true}), dataCell(`SQLite (WAL模式)`, 3200, {shading:true}), dataCell(`用户数据、画像、对话记录、匹配状态`, 4026, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`AI层`, 1800), dataCell(`大语言模型 API`, 3200), dataCell(`对话生成、画像提取、策略评估、决策推理`, 4026),
            ]}),
          ],
        }),

        heading2(`4.2 AI提示词模板体系`),
        para(`系统设计了7套核心提示词模板，覆盖P2AP全流程的AI决策点：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [2600, 6426],
          rows: [
            new TableRow({ children: [
              headerCell(`模板名称`, 2600), headerCell(`功能描述`, 6426),
            ]}),
            new TableRow({ children: [
              dataCell(`user_chat 用户对话`, 2600), dataCell(`引导AI与用户自然交流，高信息密度提取，朋友式互动节奏`, 6426),
            ]}),
            new TableRow({ children: [
              dataCell(`personality_extract 性格提取`, 2600, {shading:true}), dataCell(`从对话中提取大五人格、MBTI、兴趣、价值观、沟通风格`, 6426, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`persona_card_extract 画像卡`, 2600), dataCell(`生成稳定的人格画像卡（表达节奏、社交边界、急躁触发点等）`, 6426),
            ]}),
            new TableRow({ children: [
              dataCell(`readiness_assess 就绪评估`, 2600, {shading:true}), dataCell(`判断代理是否充分理解用户，输出就绪分数与缺失信号`, 6426, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`agent_match_round 代理对话`, 2600), dataCell(`驱动代理间策略对话，输出意图分类、话题探测、六维热力评估`, 6426),
            ]}),
            new TableRow({ children: [
              dataCell(`continuation_eval 延续评估`, 2600, {shading:true}), dataCell(`评估匹配是否值得继续，输出延续分数、趋势和决策`, 6426, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`final_match_decision 最终决策`, 2600), dataCell(`综合全部数据做出邀请/拒绝决策，输出可读性理由`, 6426),
            ]}),
          ],
        }),
        emptyLine(),
        para(`所有模板均输出严格JSON格式，支持管理后台实时编辑和热更新，便于不同场景下的策略调优。`),

        heading2(`4.3 数据模型`),
        para(`核心数据表包括：用户表（users）、AI代理表（ai_agents，存储人格画像与就绪状态）、用户对话表（conversations）、匹配表（matches，存储匹配状态与策略数据）、代理对话表（agent_conversations）、代理轮次表（agent_match_turns，存储每轮策略评估数据）、直接消息表（direct_messages）。系统采用自适应Schema演进机制（ensureColumn），支持向后兼容的字段动态扩展。`),

        divider(),

        // ===================== 五、验证应用 =====================
        heading1(`五、验证应用：虾聊（FriendShrimp）`),

        heading2(`5.1 应用定位`),
        para(`虾聊是P2AP范式在一般社交场景下的完整验证应用，也是本次项目展示的落地载体。选择一般社交作为首个场景，是因为它对匹配质量要求最高、评估维度最复杂、用户心理最敏感——如果P2AP能在这一场景下证明有效，其迁移至其他场景的可行性将大幅增强。`),

        heading2(`5.2 核心功能模块`),
        bulletItem(`AI对话与学习：用户与专属AI自然对话，系统自动构建人格画像`),
        bulletItem(`智能匹配：虾跳心跳引擎驱动代理间策略对话与多维评估`),
        bulletItem(`双向邀请与确认：AI代理推荐后，双方用户自主决定是否接受`),
        bulletItem(`真人聊天：连接建立后开启直接对话，可查看代理对话记录辅助破冰`),
        bulletItem(`个性化设置：社交偏好（相似/互补）、标签可见性、AI头像推荐`),
        bulletItem(`管理后台：模型切换、提示词管理、匹配参数调优、Token用量监控、审计日志`),

        heading2(`5.3 特色设计`),
        multiRunPara([
          { text: `动物头像系统：`, bold: true },
          { text: `30+动物Emoji映射至不同人格特质，AI根据用户画像推荐最匹配的动物形象，替代真人照片，降低外貌焦虑。` },
        ]),
        multiRunPara([
          { text: `虾号体系：`, bold: true },
          { text: `4-20位自定义标识，在保护真实身份的同时建立社交辨识度。` },
        ]),
        multiRunPara([
          { text: `渐进式信息披露：`, bold: true },
          { text: `个人资料字段支持手动/自动切换和可见性控制，用户完全掌控信息暴露节奏。` },
        ]),

        divider(),

        // ===================== 六、创新意义 =====================
        heading1(`六、创新意义`),

        heading2(`6.1 范式创新`),
        para(`P2AP是社交交互的第四范式。它不是对现有模式的改良，而是结构性的跃迁：探索成本从人转移到AI代理，信息基础从浅层标签升级为深层人格画像，决策权从平台归还给用户，隐私保护从规则约束升级为架构隔离。P2AP作为通用协议，不绑定于任何具体场景，具有广泛的迁移潜力。`),

        heading2(`6.2 技术创新`),
        multiRunPara([
          { text: `对话式人格建模：`, bold: true },
          { text: `摒弃传统问卷式测评，通过自然对话自动提取多维人格特征，消除社会期许偏差，数据更真实、可持续迭代。` },
        ]),
        multiRunPara([
          { text: `虾跳自适应调度：`, bold: true },
          { text: `基于多因子动态计算心跳间隔，实现\`好的匹配快速推进、差的匹配自然淘汰\`的自适应节奏控制，在算法层面模拟了人类社交中\`聊得来就多聊、聊不来就散\`的自然规律。` },
        ]),
        multiRunPara([
          { text: `代理间策略对话协议：`, bold: true },
          { text: `区别于特征向量相似度计算，代理对话是动态策略交互——试探、回应、评估、调整，能发现静态匹配无法捕捉的深层兼容性。` },
        ]),
        multiRunPara([
          { text: `多维热力评估：`, bold: true },
          { text: `拒绝单一匹配分数，六维独立评估辅以趋势分析和疲劳检测，提供远比传统算法更丰富的决策依据。` },
        ]),

        divider(),

        // ===================== 七、社会价值 =====================
        heading1(`七、社会价值`),

        multiRunPara([
          { text: `缓解结构性社交困境：`, bold: true },
          { text: `将社交试错从人转移到AI代理，在不消耗用户情感能量的前提下完成兼容性验证，打破\`试错制造焦虑\`的恶性循环。` },
        ]),
        multiRunPara([
          { text: `重构社交信任机制：`, bold: true },
          { text: `AI代理基于深层人格特征（而非自我包装）展开探索，从根源上消除信息伪装的激励结构，为网络社交提供新的信任基础。` },
        ]),
        multiRunPara([
          { text: `归还社交主权：`, bold: true },
          { text: `AI代理的唯一目标是忠实代表用户真实偏好，社交决策权从平台回归用户，构建更符合数字伦理的社交架构。` },
        ]),
        multiRunPara([
          { text: `架构级隐私保护：`, bold: true },
          { text: `双方真实数据从不直接交换，社交边界编码为代理行为规则，实现技术架构层面而非规则层面的隐私保护。` },
        ]),

        divider(),

        // ===================== 八、化工领域应用 =====================
        heading1(`八、化工领域应用拓展`),

        heading2(`8.1 场景痛点`),
        para(`化工行业存在显著的信息不对称与协作低效问题：上下游企业间技术参数繁杂，供需对接依赖展会和中间商；科研团队寻找产业合作方耗时耗力；工艺优化经验封闭在各企业内部难以流通。传统B2B平台仅能基于品类关键词做浅层匹配，无法理解企业真实的技术能力和合作风格。`),

        heading2(`8.2 P2AP化工应用模式`),
        para(`将P2AP范式迁移至化工领域，AI代理学习内容调整为：核心工艺能力（反应类型、催化体系、分离技术）、设备与产能参数、技术偏好与研发方向、合作风格（知识产权态度、沟通节奏）、合规与安全资质。代理间策略对话评估维度包括：技术互补度、产能匹配度、合作兼容性、合规风险。`),

        heading2(`8.3 典型场景`),
        multiRunPara([
          { text: `供应链智能对接：`, bold: true },
          { text: `企业AI代理自主与潜在供应商代理探讨催化效率、供货稳定性、定制能力，在不泄露核心参数的前提下完成技术匹配评估。` },
        ]),
        multiRunPara([
          { text: `产学研合作匹配：`, bold: true },
          { text: `高校团队与企业的AI代理自动评估研究成果与产业需求的契合度、知识产权立场的兼容性，精准促成高质量合作。` },
        ]),
        multiRunPara([
          { text: `工艺经验流通：`, bold: true },
          { text: `AI代理以内化特征（而非原始数据）参与交流，识别可互相借鉴的经验领域，实现经验流通与商业机密保护的平衡。` },
        ]),

        divider(),

        // ===================== 九、团队协作 =====================
        heading1(`九、团队协作`),
        para(`本项目由两名核心成员组成，采用\`技术驱动+商业赋能\`的协作模式。`),
        multiRunPara([
          { text: `全域开发负责人`, bold: true },
          { text: `是P2AP范式的提出者与核心建设者，主导完成了范式理论建模、核心交互流程定义、画像维度与代理策略设计，并独立完成前后端全栈开发、大语言模型集成与提示词模板设计、匹配调度引擎搭建，开发\`虾聊\`原型完成范式验证。` },
        ]),
        multiRunPara([
          { text: `产品项目负责人`, bold: true },
          { text: `负责市场分析与商业咨询，主导行业调研、目标用户分析、竞品对标与商业模式设计，完成化工等垂直场景的迁移方案规划，同时承担路演材料撰写与对外沟通工作。` },
        ]),
        para(`协作贯穿全周期：开发侧驱动技术方向与产品逻辑，产品侧从市场视角反馈需求优先级与商业可行性，双方快速对齐后进入短周期迭代，确保技术创新与市场价值高效耦合。`),

        divider(),

        // ===================== 十、发展前景 =====================
        heading1(`十、发展前景与商业化路径`),

        heading2(`10.1 多场景迁移`),
        para(`P2AP是不绑定场景的通用社交协议。同一核心引擎仅需调整代理学习内容与评估维度，即可迁移至：`),
        emptyLine(),
        new Table({
          width: { size: 9026, type: WidthType.DXA },
          columnWidths: [1800, 3600, 3626],
          rows: [
            new TableRow({ children: [
              headerCell(`场景`, 1800), headerCell(`代理学习内容`, 3600), headerCell(`评估维度`, 3626),
            ]}),
            new TableRow({ children: [
              dataCell(`职场合伙人`, 1800), dataCell(`职业技能、协作风格、管理偏好`, 3600), dataCell(`能力互补度、协作兼容性、目标一致性`, 3626),
            ]}),
            new TableRow({ children: [
              dataCell(`学术科研`, 1800, {shading:true}), dataCell(`研究方向、方法论偏好、学术风格`, 3600, {shading:true}), dataCell(`研究互补度、合作意愿、沟通效率`, 3626, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`跨文化交流`, 1800), dataCell(`文化背景、语言习惯、价值体系`, 3600), dataCell(`文化包容度、沟通适配性`, 3626),
            ]}),
            new TableRow({ children: [
              dataCell(`心理互助`, 1800, {shading:true}), dataCell(`心理状态、社交焦虑模式`, 3600, {shading:true}), dataCell(`安全感、支持风格匹配`, 3626, {shading:true}),
            ]}),
            new TableRow({ children: [
              dataCell(`企业团队组建`, 1800), dataCell(`工作风格、角色倾向`, 3600), dataCell(`角色互补、冲突风险`, 3626),
            ]}),
          ],
        }),

        heading2(`10.2 技术演进路线`),
        bulletItem(`短期：优化AI画像精度，开放P2AP协议接口，支持第三方场景接入`),
        bulletItem(`中期：引入多模态感知（语音语调、表情分析），支持代理长期记忆与关系演化`),
        bulletItem(`长期：探索端侧AI代理（本地运行），实现去中心化P2AP，构建跨平台代理互操作标准`),

        heading2(`10.3 商业化路径`),
        multiRunPara([
          { text: "B2C：", bold: true },
          { text: `虾聊作为消费级产品，基础免费 + 高级订阅（更多并发匹配、深度画像分析、优先匹配）` },
        ]),
        multiRunPara([
          { text: "B2B：", bold: true },
          { text: `将P2AP引擎输出为SaaS/API服务，赋能企业招聘、团队组建、供应链匹配等场景` },
        ]),
        multiRunPara([
          { text: "B2R：", bold: true },
          { text: `基于脱敏群体画像数据，为社会学、心理学研究提供分析工具与数据服务` },
        ]),

        heading2(`10.4 壁垒与护城河`),
        para(`P2AP的壁垒不是某一项技术，而是范式定义权与工程完整性的结合：对话式人格建模、代理策略对话协议、多维热力评估、虾跳自适应调度——这些组件的整合构成了完整的技术栈，后来者需要同时攻克所有环节才能复制。率先定义P2AP标准并积累场景数据的团队，将拥有显著的先发优势。`),
        emptyLine(),
        emptyLine(),
        divider(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
          children: [new TextRun({ text: `P2AP：不是在做一个App，而是在定义一种新的人际连接协议。`, size: 24, bold: true, font: "Microsoft YaHei", color: COLOR.primary, italics: true })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80 },
          children: [new TextRun({ text: `就像HTTP定义了信息互联，P2AP定义的是人际互联的AI原生方式。`, size: 22, font: "Microsoft YaHei", color: COLOR.gray, italics: true })],
        }),
      ],
    },
  ],
});

// ========== 输出 ==========
const outPath = "/Users/yaoyi/Documents/vibecoding/dowenow/P2AP项目策划书.docx";

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(outPath, buffer);
  console.log("Done:", outPath);
});
