/**
 * AI 工作流：节点的展示信息（分组、颜色、图标、说明），用于节点库、画布节点卡片、配置面板的标题。
 * 只影响展示，不写入图数据
 */
import type { InjectionKey } from 'vue'
import { AiWorkflowNodeTypeEnum } from '@/views/ai1/utils/constants'

/** 节点的展示信息 */
export interface WorkflowNodeMeta {
  icon: string // 图标
  color: string // 主色：图标底色、卡片与配置面板的色条
  description: string // 一句话说明，节点库里悬停展示
}

/** 节点分组：节点库按此顺序分组展示 */
export interface WorkflowNodeGroup {
  key: string
  label: string
  color: string // 分组主色，组内节点共用
  types: string[] // 组内可添加的节点类型，按此顺序展示
}

const COLOR_BASIC = '#64748b'
const COLOR_AI = '#6366f1'
const COLOR_LOGIC = '#f59e0b'
const COLOR_INTEGRATION = '#0ea5e9'
const COLOR_MEDIA = '#a855f7'
const COLOR_START = '#10b981'
const COLOR_END = '#f43f5e'

/** 节点库的分组；开始、结束节点固定各一个，不在节点库里 */
export const WORKFLOW_NODE_GROUPS: WorkflowNodeGroup[] = [
  {
    key: 'basic',
    label: '基础',
    color: COLOR_BASIC,
    types: [AiWorkflowNodeTypeEnum.TEMPLATE]
  },
  {
    key: 'ai',
    label: 'AI',
    color: COLOR_AI,
    types: [
      AiWorkflowNodeTypeEnum.LLM,
      AiWorkflowNodeTypeEnum.AGENT,
      AiWorkflowNodeTypeEnum.KNOWLEDGE,
      AiWorkflowNodeTypeEnum.INTENT,
      AiWorkflowNodeTypeEnum.SEARCH
    ]
  },
  {
    key: 'logic',
    label: '逻辑',
    color: COLOR_LOGIC,
    types: [
      AiWorkflowNodeTypeEnum.CONDITION,
      AiWorkflowNodeTypeEnum.LOOP,
      AiWorkflowNodeTypeEnum.CONFIRM
    ]
  },
  {
    key: 'integration',
    label: '集成',
    color: COLOR_INTEGRATION,
    types: [
      AiWorkflowNodeTypeEnum.HTTP,
      AiWorkflowNodeTypeEnum.CODE,
      AiWorkflowNodeTypeEnum.MCP,
      AiWorkflowNodeTypeEnum.TOOL,
      AiWorkflowNodeTypeEnum.CHANNEL
    ]
  },
  {
    key: 'media',
    label: '多模态',
    color: COLOR_MEDIA,
    types: [
      AiWorkflowNodeTypeEnum.IMAGE,
      AiWorkflowNodeTypeEnum.OCR,
      AiWorkflowNodeTypeEnum.ASR,
      AiWorkflowNodeTypeEnum.SPEECH,
      AiWorkflowNodeTypeEnum.VIDEO,
      AiWorkflowNodeTypeEnum.MUSIC,
      AiWorkflowNodeTypeEnum.MINDMAP
    ]
  }
]

/** 可添加、删除的节点类型：节点库里的全部节点；开始、结束节点不在其中 */
export const WORKFLOW_ADDABLE_NODE_TYPES: string[] = WORKFLOW_NODE_GROUPS.flatMap(
  (group) => group.types
)

/** 从节点库拖拽到画布时，携带节点类型的数据格式 */
export const WORKFLOW_NODE_DRAG_DATA_TYPE = 'application/ai-workflow-node'

/** 不支持单节点试跑的节点类型，与后端 AiWorkflowRunServiceImpl 一致：开始节点没有执行逻辑，循环、人工确认依赖整次运行 */
export const WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES: string[] = [
  AiWorkflowNodeTypeEnum.START,
  AiWorkflowNodeTypeEnum.LOOP,
  AiWorkflowNodeTypeEnum.CONFIRM
]

/** 画布节点卡片从编辑器拿到的操作；只读画布（运行回放、版本快照）没有提供，卡片不显示这些入口 */
export interface WorkflowNodeCardActions {
  /** 从节点的出口插入节点：handleId 为条件分支、意图识别的出口编号，普通节点为空；anchor 为点击的「+」 */
  openInsert: (nodeId: string, handleId: string | undefined, anchor: HTMLElement) => void
  /** 单节点试跑：由设计页打开试跑弹窗 */
  openDebug: (nodeId: string) => void
}

/** 画布节点卡片操作的注入键 */
export const WORKFLOW_NODE_CARD_ACTIONS_KEY: InjectionKey<WorkflowNodeCardActions> = Symbol(
  'aiWorkflowNodeCardActions'
)

/** 各节点类型的展示信息 */
const WORKFLOW_NODE_METAS: Record<string, WorkflowNodeMeta> = {
  [AiWorkflowNodeTypeEnum.START]: {
    icon: 'ep:video-play',
    color: COLOR_START,
    description: '工作流的入口，定义运行时填写的参数'
  },
  [AiWorkflowNodeTypeEnum.END]: {
    icon: 'ep:circle-check',
    color: COLOR_END,
    description: '工作流的出口，定义最终输出'
  },
  [AiWorkflowNodeTypeEnum.TEMPLATE]: {
    icon: 'ep:document',
    color: COLOR_BASIC,
    description: '把上游节点的输出拼成一段文本'
  },
  [AiWorkflowNodeTypeEnum.LLM]: {
    icon: 'ep:cpu',
    color: COLOR_AI,
    description: '调用对话模型生成文本，可以要求按 JSON Schema 输出'
  },
  [AiWorkflowNodeTypeEnum.AGENT]: {
    icon: 'ep:user',
    color: COLOR_AI,
    description: '调用一个智能体完成任务，智能体可以使用自己的工具与知识库'
  },
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: {
    icon: 'ep:collection',
    color: COLOR_AI,
    description: '从知识库检索与问题相关的片段'
  },
  [AiWorkflowNodeTypeEnum.INTENT]: {
    icon: 'ep:aim',
    color: COLOR_AI,
    description: '由模型判断内容属于哪个意图，走对应的出口'
  },
  [AiWorkflowNodeTypeEnum.SEARCH]: {
    icon: 'ep:search',
    color: COLOR_AI,
    description: '联网搜索，返回结果列表'
  },
  [AiWorkflowNodeTypeEnum.CONDITION]: {
    icon: 'ep:share',
    color: COLOR_LOGIC,
    description: '按条件走不同的出口'
  },
  [AiWorkflowNodeTypeEnum.LOOP]: {
    icon: 'ep:refresh',
    color: COLOR_LOGIC,
    description: '对列表里的每一项执行一遍循环体内的节点'
  },
  [AiWorkflowNodeTypeEnum.CONFIRM]: {
    icon: 'ep:finished',
    color: COLOR_LOGIC,
    description: '暂停运行，等待人工确认或填写表单后继续'
  },
  [AiWorkflowNodeTypeEnum.HTTP]: {
    icon: 'ep:link',
    color: COLOR_INTEGRATION,
    description: '请求一个 HTTP 接口'
  },
  [AiWorkflowNodeTypeEnum.CODE]: {
    icon: 'ep:edit-pen',
    color: COLOR_INTEGRATION,
    description: '执行一段 JavaScript 代码处理数据'
  },
  [AiWorkflowNodeTypeEnum.MCP]: {
    icon: 'ep:connection',
    color: COLOR_INTEGRATION,
    description: '直接调用 MCP 服务的一个工具，不经过模型'
  },
  [AiWorkflowNodeTypeEnum.TOOL]: {
    icon: 'ep:tools',
    color: COLOR_INTEGRATION,
    description: '直接执行工具管理里的一个工具，不经过模型'
  },
  [AiWorkflowNodeTypeEnum.CHANNEL]: {
    icon: 'ep:bell',
    color: COLOR_INTEGRATION,
    description: '往飞书、钉钉、企业微信、邮件等消息渠道推送一条消息'
  },
  [AiWorkflowNodeTypeEnum.IMAGE]: {
    icon: 'ep:picture',
    color: COLOR_MEDIA,
    description: '按提示词生成图片'
  },
  [AiWorkflowNodeTypeEnum.OCR]: {
    icon: 'ep:reading',
    color: COLOR_MEDIA,
    description: '识别图片、文档里的文字'
  },
  [AiWorkflowNodeTypeEnum.ASR]: {
    icon: 'ep:microphone',
    color: COLOR_MEDIA,
    description: '把语音转成文字'
  },
  [AiWorkflowNodeTypeEnum.SPEECH]: {
    icon: 'ep:chat-line-round',
    color: COLOR_MEDIA,
    description: '把文字合成语音'
  },
  [AiWorkflowNodeTypeEnum.VIDEO]: {
    icon: 'ep:video-camera',
    color: COLOR_MEDIA,
    description: '按提示词生成视频'
  },
  [AiWorkflowNodeTypeEnum.MUSIC]: {
    icon: 'ep:headset',
    color: COLOR_MEDIA,
    description: '按提示词生成音乐'
  },
  [AiWorkflowNodeTypeEnum.MINDMAP]: {
    icon: 'ep:operation',
    color: COLOR_MEDIA,
    description: '把内容整理成思维导图'
  }
}

/** 未知类型的展示信息 */
const WORKFLOW_NODE_META_FALLBACK: WorkflowNodeMeta = {
  icon: 'ep:question-filled',
  color: COLOR_BASIC,
  description: ''
}

/** 节点类型的展示信息；未知类型返回兜底信息 */
export const getWorkflowNodeMeta = (type?: string): WorkflowNodeMeta =>
  WORKFLOW_NODE_METAS[type || ''] || WORKFLOW_NODE_META_FALLBACK
