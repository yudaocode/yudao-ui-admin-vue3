/**
 * AI 平台的枚举
 */
export const AiPlatformEnum = {
  ALIBABA: 'ALIBABA', // 阿里
  BAIDU: 'BAIDU', // 百度
  DEEPSEEK: 'DEEPSEEK', // DeepSeek
  ZHIPU: 'ZHIPU', // 智谱 AI
  IFLYTEK: 'IFLYTEK', // 讯飞
  SILICONFLOW: 'SILICONFLOW', // 硅基流动
  OPENAI: 'OPENAI', // OpenAI
  OLLAMA: 'OLLAMA', // Ollama
  STABILITYAI: 'STABILITYAI', // Stability AI
  MIDJOURNEY: 'MIDJOURNEY', // Midjourney
  SUNO: 'SUNO', // Suno AI
  TENCENT: 'TENCENT', // 腾讯
  BYTEDANCE: 'BYTEDANCE', // 字节
  MINIMAX: 'MINIMAX', // MiniMax
  KLING: 'KLING', // 可灵
  GEMINI: 'GEMINI' // 谷歌 Gemini（视频生成为 Vertex AI Veo）
}

/**
 * AI 模型类型的枚举
 */
export const AiModelTypeEnum = {
  CHAT: 1, // 聊天
  IMAGE: 2, // 图像
  VOICE: 3, // 音频
  VIDEO: 4, // 视频
  EMBEDDING: 5, // 向量
  RERANK: 6, // 重排
  MUSIC: 7, // 音乐
  OCR: 8, // 文字识别
  ASR: 9 // 语音识别
}

/**
 * AI 文字识别状态的枚举
 */
export const AiOcrStatusEnum = {
  SUCCESS: 20, // 识别成功
  FAIL: 30 // 识别失败
}

/**
 * AI 语音识别状态的枚举
 */
export const AiAsrStatusEnum = {
  SUCCESS: 20, // 识别成功
  FAIL: 30 // 识别失败
}

/**
 * AI 模型输入模态的枚举
 */
export const AiModelInputModalityEnum = {
  TEXT: 'text', // 文本（必选）
  IMAGE: 'image', // 图片
  VIDEO: 'video' // 视频
}

export const AiModelInputModalityOptions = [
  { label: '文本', value: AiModelInputModalityEnum.TEXT, disabled: true },
  { label: '图片', value: AiModelInputModalityEnum.IMAGE },
  { label: '视频', value: AiModelInputModalityEnum.VIDEO }
] // AI 模型输入模态的选项

/**
 * AI 图像生成状态的枚举
 */
export const AiImageStatusEnum = {
  IN_PROGRESS: 10, // 进行中
  SUCCESS: 20, // 已完成
  FAIL: 30 // 已失败
}

/**
 * AI 音乐生成状态的枚举
 */
export const AiMusicStatusEnum = {
  PENDING: 10, // 待处理
  IN_PROGRESS: 20, // 生成中
  SAVING: 30, // 转存中
  SUCCESS: 40, // 已完成
  FAIL: 50 // 已失败
}

/** AI 音乐是否未结束：待处理、生成中、转存中 */
export const isAiMusicRunning = (status?: number) =>
  status === AiMusicStatusEnum.PENDING ||
  status === AiMusicStatusEnum.IN_PROGRESS ||
  status === AiMusicStatusEnum.SAVING

/**
 * AI 视频状态的枚举
 */
export const AiVideoStatusEnum = {
  PENDING: 10, // 待处理
  IN_PROGRESS: 20, // 生成中
  SAVING: 30, // 转存中
  SUCCESS: 40, // 已完成
  FAIL: 50 // 已失败
}

/** AI 视频是否未结束：待处理、生成中、转存中 */
export const isAiVideoRunning = (status?: number) =>
  status === AiVideoStatusEnum.PENDING ||
  status === AiVideoStatusEnum.IN_PROGRESS ||
  status === AiVideoStatusEnum.SAVING

/**
 * AI 视频创作类型的枚举
 */
export const AiVideoTypeEnum = {
  GENERATE: 1, // 视频生成
  AVATAR: 2, // 数字人口播
  MOTION: 3 // 动作模仿
}

/**
 * AI 视频生成方式的枚举
 */
export const AiVideoModeEnum = {
  TEXT: 'text', // 文生视频
  IMAGE: 'image', // 图生视频
  FIRST_LAST: 'first_last', // 首尾帧
  REFERENCE: 'reference' // 参考生视频
}

export const AiVideoModeOptions = [
  { label: '文生', value: AiVideoModeEnum.TEXT },
  { label: '图生', value: AiVideoModeEnum.IMAGE },
  { label: '首尾帧', value: AiVideoModeEnum.FIRST_LAST },
  { label: '参考', value: AiVideoModeEnum.REFERENCE }
] // AI 视频生成方式的选项：创作面板使用的短名称

export const AiVideoQualityOptions = [
  { label: '标准', value: 'std' },
  { label: '高品质', value: 'pro' }
] // AI 视频生成模式（quality）的选项：可灵旧版接口

export const AiVideoPromptExpansionModeOptions = [
  { label: '关闭', value: 'disabled' },
  { label: '均衡', value: 'balanced' },
  { label: '质量', value: 'quality' }
] // AI 视频提示词扩写（promptExpansionMode）的选项：MiniMax H3

export const AiVideoShotTypeOptions = [
  { label: '单镜头', value: 'single' },
  { label: '多镜头', value: 'multi' }
] // AI 视频镜头类型（shotType）的选项：通义万相

/**
 * AI 短剧生成状态的枚举：角色形象、场景、视觉资产、镜头视频、成片共用；为空表示未生成
 */
export const AiDramaStatusEnum = {
  PENDING: 10, // 待处理
  IN_PROGRESS: 20, // 生成中
  SAVING: 30, // 转存中
  SUCCESS: 40, // 已完成
  FAIL: 50 // 已失败
}

/** AI 短剧是否生成中：待处理、生成中、转存中 */
export const isAiDramaRunning = (status?: number) =>
  status === AiDramaStatusEnum.PENDING ||
  status === AiDramaStatusEnum.IN_PROGRESS ||
  status === AiDramaStatusEnum.SAVING

/**
 * AI 短剧工作台步骤的枚举：只在前端使用，不保存到项目
 */
export const AiDramaStepEnum = {
  IDEA: 1, // 故事想法
  SCRIPT: 2, // 剧本审阅
  ASSET: 3, // 资产配置
  STORYBOARD: 4 // 分镜与成片
}

/**
 * AI 短剧项目状态的枚举
 */
export const AiDramaProjectStatusEnum = {
  DRAFT: 10, // 草稿
  SCRIPT_CHANGED: 20, // 剧本已修改：需要重新分析资产、拆分分镜
  STORYBOARD_READY: 30 // 分镜已就绪
}

/**
 * AI 短剧画风的枚举
 */
export const AiDramaStyleEnum = {
  SCRIPT_TONE: 1 // 随剧本基调
}

/**
 * AI 短剧音频类型的枚举
 */
export const AiDramaAudioTypeEnum = {
  SAMPLE: 1, // 角色样音
  NARRATION: 2, // 旁白
  DIALOGUE: 3, // 对白
  BGM: 4, // 配乐
  REFERENCE: 5 // 参考音频
}

/**
 * AI 短剧视觉资产类型的枚举
 */
export const AiDramaVisualAssetKindEnum = {
  PROP: 1, // 道具
  SHOT_FRAME: 2, // 关键帧
  ARCHIVED_PROP: 3, // 道具的历史版本
  ARCHIVED_SHOT_FRAME: 4 // 关键帧的历史版本
}

/**
 * AI 音乐生成模式的枚举
 */
export const AiMusicGenerateModeEnum = {
  INSPIRATION: 1, // 灵感
  CUSTOM: 2, // 自定义
  EXTEND: 3, // 续写
  CONCAT: 4, // 拼接
  UPLOAD: 5 // 上传
}

/**
 * AI PPT 状态的枚举：任务、每页共用；每页的状态为空表示待生成
 */
export const AiPptStatusEnum = {
  IN_PROGRESS: 10, // 生成中
  SUCCESS: 20, // 已完成
  FAIL: 30 // 已失败
}

/**
 * AI PPT 格式的枚举
 */
export const AiPptModeEnum = {
  DETAILED: 1, // 详细演示文稿
  SLIDES: 2 // 演示用幻灯片
}

/**
 * AI 技能文件类型的枚举
 */
export const AiSkillFileTypeEnum = {
  DIRECTORY: 1, // 目录
  FILE: 2 // 文件
}

/**
 * AI PPT 素材来源的枚举
 */
export const AiPptSourceEnum = {
  PASTE: 1, // 粘贴大纲
  UPLOAD: 2 // 上传材料
}

/**
 * AI PPT 语言的枚举
 */
export const AiPptLanguageEnum = {
  ZH_CN: 'zh-CN', // 中文
  EN: 'en' // English
}

/**
 * AI PPT 导出格式的枚举
 */
export enum AiPptExportFormatEnum {
  PPTX = 'pptx', // PPTX 演示文稿
  PDF = 'pdf' // PDF 文档
}

export const AiPptImagePlatforms = [
  AiPlatformEnum.OPENAI,
  AiPlatformEnum.SILICONFLOW,
  AiPlatformEnum.ALIBABA
] // AI PPT 支持的绘图平台

export const AiPptFileTypes = ['pdf', 'doc', 'docx', 'txt', 'md', 'markdown'] // AI PPT 材料支持的格式

/**
 * AI 写作类型（写作场景）的枚举，对应字典 ai_write_type
 */
export enum AiWriteTypeEnum {
  WRITING = 1, // 文章写作
  REPLY = 2, // 回复
  GENERAL = 3, // 通用写作
  WEEKLY_REPORT = 4, // 周报
  XIAOHONGSHU = 5, // 小红书
  REWRITE = 6, // 润色 / 改写
  TRANSLATE = 7 // 文本翻译
}

/**
 * AI 写作选项的枚举：字典 ai_write_format / ai_write_tone / ai_write_length / ai_write_language 的值 1 都是“自动”
 */
export const AiWriteOptionEnum = {
  AUTO: 1, // 自动
  TONE_PROFESSIONAL: 5 // 语气“专业”，周报默认
}

// 写作场景参数的可选值
export const AiWriteXhsStyles = ['种草', '测评', '攻略', '日常分享'] // 小红书风格
export const AiWriteRewriteModes = ['润色', '改写', '精简', '扩写'] // 润色 / 改写方式
export const AiWriteTranslateDomains = ['通用', '技术', '法律', '医学', '商务', '文学'] // 翻译领域

export const AiWriteOriginalLabels: Partial<Record<AiWriteTypeEnum, string>> = {
  [AiWriteTypeEnum.REPLY]: '原文',
  [AiWriteTypeEnum.WEEKLY_REPORT]: '本周完成事项（每行一条）',
  [AiWriteTypeEnum.REWRITE]: '原文',
  [AiWriteTypeEnum.TRANSLATE]: '原文'
} // 各场景“原文”输入框的标题：没有配置的场景不显示原文

export const AiWritePromptLabels: Record<AiWriteTypeEnum, string> = {
  [AiWriteTypeEnum.WRITING]: '写作主题',
  [AiWriteTypeEnum.REPLY]: '回复要点',
  [AiWriteTypeEnum.GENERAL]: '写作要求',
  [AiWriteTypeEnum.WEEKLY_REPORT]: '下周计划 / 问题与风险',
  [AiWriteTypeEnum.XIAOHONGSHU]: '主题 / 产品',
  [AiWriteTypeEnum.REWRITE]: '补充要求',
  [AiWriteTypeEnum.TRANSLATE]: '术语 / 补充说明'
} // 各场景“要求”输入框的标题

// ========== 【图片 UI】相关的枚举 ==========

export const ImageHotWords = [
  '中国旗袍',
  '古装美女',
  '卡通头像',
  '机甲战士',
  '童话小屋',
  '中国长城'
] // 图片热词

export const ImageHotEnglishWords = [
  'Chinese Cheongsam',
  'Ancient Beauty',
  'Cartoon Avatar',
  'Mech Warrior',
  'Fairy Tale Cottage',
  'The Great Wall of China'
] // 图片热词（英文）

// ========== 【写作 UI】相关的枚举 ==========

export const AI_WRITE_EXAMPLES = {
  [AiWriteTypeEnum.WRITING]: {
    prompt: 'vue',
    data: 'Vue.js 是一种用于构建用户界面的渐进式 JavaScript 框架。它的核心库只关注视图层，易于上手，同时也便于与其他库或已有项目整合。\n\nVue.js 的特点包括：\n- 响应式的数据绑定：Vue.js 会自动将数据与 DOM 同步，使得状态管理变得更加简单。\n- 组件化：Vue.js 允许开发者通过小型、独立和通常可复用的组件构建大型应用。\n- 虚拟 DOM：Vue.js 使用虚拟 DOM 实现快速渲染，提高了性能。\n\n在 Vue.js 中，一个典型的应用结构可能包括：\n1. 根实例：每个 Vue 应用都需要一个根实例作为入口点。\n2. 组件系统：可以创建自定义的可复用组件。\n3. 指令：特殊的带有前缀 v- 的属性，为 DOM 元素提供特殊的行为。\n4. 插值：用于文本内容，将数据动态地插入到 HTML。\n5. 计算属性和侦听器：用于处理数据的复杂逻辑和响应数据变化。\n6. 条件渲染：根据条件决定元素的渲染。\n7. 列表渲染：用于显示列表数据。\n8. 事件处理：响应用户交互。\n9. 表单输入绑定：处理表单输入和验证。\n10. 组件生命周期钩子：在组件的不同阶段执行特定的函数。\n\nVue.js 还提供了官方的路由器 Vue Router 和状态管理库 Vuex，以支持构建复杂的单页应用（SPA）。\n\n在开发过程中，开发者通常会使用 Vue CLI，这是一个强大的命令行工具，用于快速生成 Vue 项目脚手架，集成了诸如 Babel、Webpack 等现代前端工具，以及热重载、代码检测等开发体验优化功能。\n\nVue.js 的生态系统还包括大量的第三方库和插件，如 Vuetify（UI 组件库）、Vue Test Utils（测试工具）等，这些都极大地丰富了 Vue.js 的开发生态。\n\n总的来说，Vue.js 是一个灵活、高效的前端框架，适合从小型项目到大型企业级应用的开发。它的易用性、灵活性和强大的社区支持使其成为许多开发者的首选框架之一。'
  },
  [AiWriteTypeEnum.REPLY]: {
    originalContent: '领导，我想请假',
    prompt: '不批',
    data: '您的请假申请已收悉，经核实和考虑，暂时无法批准您的请假申请。\n\n如有特殊情况或紧急事务，请及时与我联系。\n\n祝工作顺利。\n\n谢谢。'
  },
  // 以下新场景的示例只填表单，不在预览放生成结果
  [AiWriteTypeEnum.GENERAL]: {
    prompt: '为公司年会写一段 1 分钟的开场主持词，热闹、接地气'
  },
  [AiWriteTypeEnum.WEEKLY_REPORT]: {
    originalContent: '完成登录模块重构\n修复 3 个线上问题\n评审支付对接方案',
    prompt: '下周上线新版登录；风险：第三方短信通道不稳定',
    sceneParams: { period: '本周', role: '后端开发' }
  },
  [AiWriteTypeEnum.XIAOHONGSHU]: {
    prompt: '一款适合程序员的机械键盘',
    sceneParams: { audience: '每天敲代码的程序员', style: '测评', emoji: true, tagCount: 5 }
  },
  [AiWriteTypeEnum.REWRITE]: {
    originalContent: '我们这个产品真的很好用，大家用了都说好，功能很多很强大。',
    sceneParams: { mode: '润色' }
  },
  [AiWriteTypeEnum.TRANSLATE]: {
    originalContent: '芋道是一个开源的快速开发平台。\n\n- 支持多租户\n- 支持工作流',
    sceneParams: {
      sourceLanguage: AiWriteOptionEnum.AUTO,
      targetLanguage: 3,
      domain: '技术',
      preserveFormat: true
    }
  }
} // 写作场景点击示例时的数据，按写作场景区分

// ========== 【思维导图 UI】相关的枚举 ==========

export const MindMapContentExample = `# Java 技术栈

## 核心技术
### Java SE
### Java EE

## 框架
### Spring
#### Spring Boot
#### Spring MVC
#### Spring Data
### Hibernate
### MyBatis

## 构建工具
### Maven
### Gradle

## 版本控制
### Git
### SVN

## 测试工具
### JUnit
### Mockito
### Selenium

## 应用服务器
### Tomcat
### Jetty
### WildFly

## 数据库
### MySQL
### PostgreSQL
### Oracle
### MongoDB

## 消息队列
### Kafka
### RabbitMQ
### ActiveMQ

## 微服务
### Spring Cloud
### Dubbo

## 容器化
### Docker
### Kubernetes

## 云服务
### AWS
### Azure
### Google Cloud

## 开发工具
### IntelliJ IDEA
### Eclipse
### Visual Studio Code` // 思维导图已有内容生成示例 *

// ========== 【思考配置】相关的枚举 ==========

export const AI_REASONING_LEVEL_LABELS: Record<string, string> = {
  off: '关闭',
  on: '开启',
  minimal: '最低',
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '很高',
  max: '最高'
} // AI 思考档位的展示名，未列出的档位直接展示档位值

/** AI 思考配置的预设 */
export interface AiReasoningPreset {
  key: string // 预设标识
  name: string // 预设名称
  note: string // 说明
  defaultLevel: string // 默认档位
  levels: [string, Record<string, unknown>][] // 档位及思考参数，从低到高
}

/**
 * AI 思考配置的预设
 *
 * 只覆盖方案中已核对过官方文档的厂商和型号；预设只是示例，保存前仍需按厂商文档核对
 */
export const AiReasoningPresets: AiReasoningPreset[] = [
  {
    key: 'deepseek',
    name: 'DeepSeek · 默认 high',
    note: '思考模式下 temperature 被厂商忽略。',
    defaultLevel: 'high',
    levels: [
      ['off', { thinking: { type: 'disabled' } }],
      ['low', { thinking: { type: 'enabled' }, reasoning_effort: 'low' }],
      ['high', { thinking: { type: 'enabled' }, reasoning_effort: 'high' }],
      ['max', { thinking: { type: 'enabled' }, reasoning_effort: 'max' }]
    ]
  },
  {
    key: 'glm53',
    name: 'GLM-5.3 · 只有一个非 off 档',
    note: '官方文档：GLM-5.3 不能关闭思考。',
    defaultLevel: 'on',
    levels: [['on', { thinking: { type: 'enabled' } }]]
  },
  {
    key: 'kimi3',
    name: 'Kimi k3（没有 off 档）',
    note: 'k3 系列只支持 reasoning_effort。没有 off 只表示没提供关闭选项，不代表厂商一定在思考。',
    defaultLevel: 'max',
    levels: [
      ['low', { reasoning_effort: 'low' }],
      ['high', { reasoning_effort: 'high' }],
      ['max', { reasoning_effort: 'max' }]
    ]
  },
  {
    key: 'minimax',
    name: 'MiniMax · MiniMax-M3',
    note: 'M3.1-Flash 传 disabled 返回 400，该型号不要配 off；M2.x 的 off 不生效。',
    defaultLevel: 'on',
    levels: [
      ['off', { thinking: { type: 'disabled' } }],
      ['on', { thinking: { type: 'adaptive' } }]
    ]
  },
  {
    key: 'mimo',
    name: '小米 MiMo · V2.6 系列',
    note: '默认开启思考；思考模式下 temperature、top_p 被厂商固定为推荐值。',
    defaultLevel: 'on',
    levels: [
      ['off', { thinking: { type: 'disabled' } }],
      ['on', { thinking: { type: 'enabled' } }]
    ]
  },
  {
    key: 'qwen',
    name: '通义 · 混合思考模型',
    note: '未配置时仍是 enableThinking(true)。配置后每档必须写 enable_thinking；「仅思考」模型无法关闭。',
    defaultLevel: 'on',
    levels: [
      ['off', { enable_thinking: false }],
      ['on', { enable_thinking: true }]
    ]
  },
  {
    key: 'openai',
    name: 'OpenAI · 推理模型（Chat）',
    note: 'reasoning_effort 控制推理强度。OpenAI 官方走 Responses API，按模型处理温度，中转按 Chat Completions 传参。',
    defaultLevel: 'medium',
    levels: [
      ['low', { reasoning_effort: 'low' }],
      ['medium', { reasoning_effort: 'medium' }],
      ['high', { reasoning_effort: 'high' }]
    ]
  },
  {
    key: 'openrouter',
    name: 'OpenRouter（OpenAI 平台 + 自定义 URL）',
    note: 'reasoning 通过 extraBody 追加到请求顶层。exclude 只隐藏返回内容，不能当关闭用。',
    defaultLevel: 'high',
    levels: [
      ['off', { reasoning: { enabled: false } }],
      ['low', { reasoning: { effort: 'low' } }],
      ['high', { reasoning: { effort: 'high' } }]
    ]
  }
]

/**
 * AI MCP 传输方式的枚举
 */
export const AiMcpTransportEnum = {
  HTTP: 'http', // 远程（Streamable HTTP）
  STDIO: 'stdio' // 本地进程（stdio）
} as const

export const AiMcpTransportOptions = [
  { label: '远程（Streamable HTTP）', value: AiMcpTransportEnum.HTTP },
  { label: '本地进程（stdio）', value: AiMcpTransportEnum.STDIO }
] // AI MCP 传输方式的选项

/**
 * AI 会话消息生成状态的枚举
 */
export const AiSessionMessageStatusEnum = {
  GENERATING: 0, // 生成中
  SUCCESS: 1, // 完成
  FAILED: 2, // 失败
  STOPPED: 3 // 已停止
} as const

/**
 * AI 会话流 SSE 事件类型的枚举
 */
export const AiSessionStreamEventEnum = {
  STREAM: 'stream', // 结果流标识（助手消息编号）
  DELTA: 'delta', // 片段文本增量
  PART: 'part', // 完整片段
  REFS: 'refs', // 引用（知识库、联网搜索）
  USAGE: 'usage', // Token 用量
  COMPACTION: 'compaction', // 上下文压缩：开始、结束
  PING: 'ping', // 心跳
  SUBAGENT_DONE: 'subagent_done', // 子 Agent 结束（仅根会话）：子会话、终态、Token
  IDLE: 'idle', // 跟随结束（仅根会话）：没有后续，服务端随即关闭；区别于意外断开，不再重连
  DONE: 'done', // 生成结束
  ERROR: 'error' // 生成失败
} as const

/**
 * AI 工具调用状态的枚举
 */
export const AiToolCallStatusEnum = {
  RUNNING: 10, // 执行中
  SUCCESS: 20, // 成功
  FAILED: 30, // 失败
  UNKNOWN: 40 // 结果未知
} as const

/**
 * AI 会话消息中工具调用确认状态的枚举，对应后端 AiSessionMessageToolConfirmStatusEnum
 */
export const AiToolConfirmStatusEnum = {
  WAITING: 10, // 待确认
  APPROVED: 20, // 已允许
  REJECTED: 30, // 已拒绝
  EXPIRED: 40, // 已失效：用户没有确认就发送了新消息
  CANCELED: 50 // 已取消
} as const

/**
 * AI 会话消息中 todo_write 计划项状态的枚举
 */
export const AiSessionMessageTodoStatusEnum = {
  PENDING: 'pending', // 待处理
  IN_PROGRESS: 'in_progress', // 进行中
  COMPLETED: 'completed' // 已完成
} as const

/**
 * AI 会话消息角色的枚举
 */
export const AiSessionMessageRoleEnum = {
  USER: 'user', // 用户
  ASSISTANT: 'assistant', // 助手
  SUMMARY: 'summary' // 上下文摘要：按折叠卡展示
} as const

/**
 * AI 会话消息片段类型的枚举
 */
export const AiSessionMessagePartTypeEnum = {
  TEXT: 'text', // 正文
  REASONING: 'reasoning', // 思考
  TOOL: 'tool', // 工具调用
  COMPACTION: 'compaction', // 上下文压缩，仅上下文摘要消息使用，界面不展示
  NOTICE: 'notice' // 后台子 Agent 的结束通知
} as const

export const AI_SUB_AGENT_TOOL_NAME = 'call_agent' // AI 子 Agent 的工具名

/**
 * AI 会话流上下文压缩事件状态的枚举
 */
export const AiSessionCompactionStatusEnum = {
  STARTED: 'started', // 开始
  FINISHED: 'finished' // 结束：摘要成功落库时带 summaryMessageId
} as const

/**
 * AI 会话来源栏类型的枚举
 */
export const AiSessionSourceTypeEnum = {
  WEB: 'web', // 网页
  KNOWLEDGE: 'knowledge' // 知识引用
} as const

/**
 * AI 知识库文档预览类型的枚举
 */
export const AiKnowledgeDocumentPreviewTypeEnum = {
  ORIGINAL: 'ORIGINAL', // 原文
  MARKDOWN: 'MARKDOWN', // Markdown
  SUMMARY: 'SUMMARY' // 解析摘要
} as const

export const AI_HOME_USAGE_DAYS = [7, 14, 30] // AI 首页使用概览支持的统计天数，含今天

/**
 * AI 用量明细维度的枚举
 */
export const AiUsageDimensionEnum = {
  USER: 'user', // 用户
  AGENT: 'agent', // Agent
  MODEL: 'model', // 模型
  DATE: 'date' // 日期
} as const

/**
 * AI 用量趋势粒度的枚举
 */
export const AiUsageGranularityEnum = {
  DAY: 'day', // 按日
  HOUR: 'hour' // 按小时，时间范围不超过 2 天
} as const

/**
 * AI 沙箱执行后端的枚举
 */
export const AiSandboxBackendTypeEnum = {
  RUNNER_LOCAL: 1, // 本机 Runner：在服务所在主机上直接执行，需部署开启 yudao.ai.sandbox.runner-enabled
  RUNNER_REMOTE: 2, // 远程 Runner：经 SSH 在远程 Linux 或 Windows 主机执行（自动识别），SFTP 同步工作文件；同受 runner-enabled 开关控制
  DOCKER: 10 // Docker：Linux 容器
} as const

/**
 * AI 沙箱远程 Runner 的 SSH 认证方式
 */
export const AiSandboxSshAuthTypeEnum = {
  PASSWORD: 'password', // 口令
  PRIVATE_KEY: 'privateKey' // 私钥
} as const

/**
 * AI 敏感词命中动作的枚举，对应后端 AiSensitiveWordActionEnum
 */
export const AiSensitiveWordActionEnum = {
  BLOCK: 1, // 阻断：用户输入命中时拒绝发送
  REPLACE: 2, // 替换：命中的词替换成替换文本后再发送
  WARN: 3 // 仅告警：只记录日志
} as const

/**
 * AI Agent 工具选择策略的枚举，对应后端 AiToolChoiceStrategyEnum
 */
export const AiToolChoiceStrategyEnum = {
  NONE: 0, // 不使用：要求模型不调用工具
  AUTO: 1, // 自动：由模型决定是否调用工具
  REQUIRED: 2, // 必须使用：要求模型调用工具，达到最大迭代轮数后收尾
  SPECIFIC: 3 // 指定工具：要求模型调用指定的工具，达到最大迭代轮数后收尾
} as const

/**
 * AI Agent 类型的枚举，对应后端 AiAgentModeEnum
 */
export const AiAgentModeEnum = {
  LOCAL: 1, // 本地 ReAct：使用本地的模型、系统指令与挂载的资源
  A2A: 2 // 远端 A2A：把提问转发给远端的 A2A 智能体
} as const

/**
 * AI Agent 远端 A2A 连接方式的枚举，对应后端 AiA2aTypeEnum
 */
export const AiA2aTypeEnum = {
  WELLKNOWN: 1, // Well-Known 地址：按「服务地址 + Agent Card 路径」读取 Agent Card
  NACOS: 2 // Nacos 注册中心：按 Agent 名称读取 Agent Card
} as const

/**
 * AI 脚本类型的枚举，对应后端 AiScriptTypeEnum：Hook、工具共用
 */
export const AiScriptTypeEnum = {
  BEAN: 1, // Spring Bean：代码里实现的内置 Hook、内置工具
  GROOVY: 2, // Groovy：与后端同进程执行，需要平台开启 groovy-enabled
  JAVASCRIPT: 3 // JavaScript：只做 JSON 数据转换，Hook 不支持；平台可关闭 javascript-enabled
} as const

export const AI_HOOK_SCRIPT_TYPES: number[] = [AiScriptTypeEnum.BEAN, AiScriptTypeEnum.GROOVY] // Hook 支持的脚本类型：BEAN 为内置，GROOVY 为自定义

/**
 * AI 消息渠道类型的枚举，对应后端 AiChannelTypeEnum
 */
export const AiChannelTypeEnum = {
  FEISHU: 1, // 飞书：群自定义机器人 Webhook
  DING_TALK: 2, // 钉钉：群自定义机器人 Webhook
  WE_COM: 3, // 企业微信：群机器人 Webhook
  MAIL: 4 // 邮件：SMTP
} as const

/**
 * AI 定时任务目标类型的枚举，对应后端 AiAutomationTargetTypeEnum
 */
export const AiAutomationTargetTypeEnum = {
  AGENT: 1, // Agent：新建会话，发送触发输入
  WORKFLOW: 2 // 工作流：正式运行线上版本，触发输入作为开始节点参数
} as const

/**
 * AI 定时任务执行状态的枚举，对应后端 AiAutomationLogStatusEnum
 */
export const AiAutomationLogStatusEnum = {
  RUNNING: 0, // 执行中
  SUCCESS: 20, // 成功：工作流运行到人工确认节点时也记为成功
  FAILED: 30 // 失败
} as const

/**
 * AI 沙箱实例状态的枚举
 */
export const AiSandboxInstanceStatusEnum = {
  INITIALIZING: 1, // 初始化
  ACTIVE: 2, // 使用中
  RECYCLED: 3 // 已回收
} as const

// ========== 【工作流】相关的枚举 ==========

/**
 * AI 工作流节点类型的枚举
 */
export const AiWorkflowNodeTypeEnum = {
  START: 'start', // 开始
  TEMPLATE: 'template', // 内容模板
  LLM: 'llm', // 大模型
  KNOWLEDGE: 'knowledge', // 知识检索
  CONDITION: 'condition', // 条件分支
  HTTP: 'http', // HTTP 请求
  CODE: 'code', // JS 代码
  AGENT: 'agent', // Agent
  SEARCH: 'search', // 联网搜索
  LOOP: 'loop', // 循环
  CONFIRM: 'confirm', // 人工确认
  IMAGE: 'image', // 生图
  OCR: 'ocr', // 文字识别
  ASR: 'asr', // 语音识别
  SPEECH: 'speech', // 语音合成
  VIDEO: 'video', // 生成视频
  MUSIC: 'music', // 生成音乐
  MINDMAP: 'mindmap', // 思维导图
  MCP: 'mcp', // MCP 调用
  TOOL: 'tool', // 工具执行
  INTENT: 'intent', // 意图识别
  CHANNEL: 'channel', // 渠道消息
  END: 'end' // 结束
}

/**
 * AI 工作流运行状态的枚举，对应字典 ai_workflow_run_status
 */
export const AiWorkflowRunStatusEnum = {
  RUNNING: 10, // 运行中
  SUCCESS: 20, // 成功
  FAILED: 30, // 失败
  CANCELED: 40, // 已取消
  WAITING: 50 // 等待确认：执行到人工确认节点时挂起，提交确认后继续
}

/** AI 工作流是否运行中：运行中需要继续轮询 */
export const isAiWorkflowRunning = (status?: number) => status === AiWorkflowRunStatusEnum.RUNNING

/** AI 工作流是否等待确认：可以提交确认或停止 */
export const isAiWorkflowWaiting = (status?: number) => status === AiWorkflowRunStatusEnum.WAITING

/**
 * AI 工作流节点运行状态的枚举，对应字典 ai_workflow_node_run_status
 *
 * 与运行状态含义相同的取相同的值；没有运行记录的节点前端按未执行展示
 */
export const AiWorkflowNodeRunStatusEnum = {
  RUNNING: 10, // 运行中
  SUCCESS: 20, // 成功
  FAILED: 30, // 失败
  CANCELED: 40, // 已取消
  WAITING: 50, // 等待确认：人工确认节点挂起中
  NOT_EXECUTED: 60 // 未执行：预留，暂未使用
}

// ========== AI 绘图 ==========

/** AI 绘图涉及的平台 */
export const AiImagePlatformEnum = {
  OPENAI: 'OPENAI', // OpenAI
  ALIBABA: 'ALIBABA', // 阿里
  SILICONFLOW: 'SILICONFLOW', // 硅基流动
  STABILITYAI: 'STABILITYAI', // Stability AI
  BYTEDANCE: 'BYTEDANCE', // 字节
  MIDJOURNEY: 'MIDJOURNEY' // Midjourney
}

/** AI 绘图的生成方式 */
export const AiImageModeEnum = {
  DRAW: 10, // AI 生图：通用模型，含 Seedream
  MIDJOURNEY_IMAGINE: 20, // MJ 文生图
  MIDJOURNEY_IMAGE: 21, // MJ 图生图
  MIDJOURNEY_BLEND: 22, // MJ 融图
  MIDJOURNEY_SWAP_FACE: 23, // MJ 换脸
  MIDJOURNEY_CONSISTENCY: 24, // MJ 一致性
  MIDJOURNEY_ACTION: 30, // MJ 按钮动作
  MIDJOURNEY_MODAL: 31 // MJ 局部重绘
}

/** AI 绘图输入图片的角色 */
export const AiImageInputRoleEnum = {
  REFERENCE: 'reference', // 参考图
  BLEND: 'blend', // 融图
  SWAP_SOURCE: 'swap_source', // 换脸：来源脸
  SWAP_TARGET: 'swap_target', // 换脸：目标图
  CREF: 'cref', // 角色参考
  SREF: 'sref', // 风格参考
  MASK: 'mask' // 局部重绘蒙版
}

// ========== AI 知识库 ==========

/** 检索模式（字符串） */
export const KnowledgeRetrievalModeEnum = {
  VECTOR: 'VECTOR', // 向量
  KEYWORD: 'KEYWORD', // 全文
  HYBRID: 'HYBRID' // 混合
}

/** 全文索引状态 */
export const KnowledgeSearchIndexStatusEnum = {
  NONE: 0, // 未构建
  BUILDING: 10, // 构建中
  READY: 20, // 就绪
  FAIL: 30 // 失败
}

/** 融合策略 */
export const KnowledgeFusionStrategyEnum = {
  RRF: 1, // RRF（倒数排名融合）
  WEIGHTED_SUM: 2 // 加权和
}

/** 解析引擎 */
export const KnowledgeParseEngineEnum = {
  BUILTIN: 1, // 内置解析
  DOCLING: 2 // Docling
}

/** 去重策略 */
export const KnowledgeDedupStrategyEnum = {
  NONE: 0, // 不判重
  NAME: 1, // 按文件名
  CONTENT: 2, // 按内容
  NAME_OR_CONTENT: 3 // 按文件名或内容
}

/** 冲突动作 */
export const KnowledgeDedupActionEnum = {
  REJECT: 0, // 拒绝
  SKIP: 1, // 跳过
  OVERWRITE: 2 // 覆盖
}

/** 文档处理状态 */
export const KnowledgeDocumentProcessStatusEnum = {
  PENDING: 0, // 待处理
  PARSING: 1, // 解析中
  PROCESSING: 2, // 处理中
  SUCCESS: 3, // 处理完成
  FAIL: 4 // 处理失败
}

/** 文档来源 */
export const KnowledgeDocumentSourceEnum = {
  UPLOAD: 10, // 上传
  URL: 20 // 远程链接
}

/** 文档分段方式 */
export const KnowledgeChunkStrategyEnum = {
  AUTO: 1, // 自动
  DELIMITER: 2, // 按分隔符
  REGEX: 3, // 正则
  SMART: 4 // 智能
}

/** 分段来源 */
export const KnowledgeChunkSourceEnum = {
  TEXT: 10, // 文档正文
  IMAGE: 20 // 图片（图注、OCR）
}

/** 导入预览处理结果 */
export const KnowledgeImportResultEnum = {
  IMPORT: 0, // 正常导入
  REJECT: 1, // 拒绝：整批不能提交
  SKIP: 2, // 跳过
  OVERWRITE: 3, // 覆盖旧文档
  CONFLICT: 4 // 不导入：覆盖有歧义、旧文档处理中或批内重复
}

// ========== AI 语音 ==========

/** AI 语音的状态 */
export const AiSpeechStatusEnum = {
  IN_PROGRESS: 10, // 生成中
  SUCCESS: 20, // 已完成
  FAIL: 30 // 已失败
}

export const AiSpeechStatusLabels: Record<number, string> = {
  [AiSpeechStatusEnum.IN_PROGRESS]: '生成中',
  [AiSpeechStatusEnum.SUCCESS]: '已完成',
  [AiSpeechStatusEnum.FAIL]: '已失败'
} // AI 语音的状态名字
