/**
 * AI 工作流：大模型、知识检索、条件分支、HTTP 请求、JS 代码、Agent、联网搜索、循环、人工确认、生图，
 * 文字识别、语音识别、语音合成、生成视频、生成音乐、思维导图，以及 MCP 调用、工具执行、意图识别、渠道消息节点的定义
 *
 * 配置放在 data.config；
 * 条件分支、意图识别的出边通过 edge.sourceHandle 区分：case:<分支编号 / 意图编号> 或 default。
 * 节点类型见 @/utils/constants 的 AiWorkflowNodeTypeEnum，节点名称见本文件的 AiWorkflowNodeTypeLabels；
 * 检索模式复用字典 ai_knowledge_retrieval_mode
 */
import type { AiWorkflowResourceNames } from '@/api/ai/workflow'

import {
  AiMusicGenerateModeEnum,
  AiVideoModeEnum,
  AiVideoTypeEnum,
  AiWorkflowNodeTypeEnum
} from '@/utils/constants'
import { getVideoInputRoles, VIDEO_ROLE_LABELS } from '@/views/ai/utils'

export const AiWorkflowNodeTypeLabels: Record<string, string> = {
  [AiWorkflowNodeTypeEnum.START]: '开始',
  [AiWorkflowNodeTypeEnum.TEMPLATE]: '内容模板',
  [AiWorkflowNodeTypeEnum.LLM]: '大模型',
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: '知识检索',
  [AiWorkflowNodeTypeEnum.CONDITION]: '条件分支',
  [AiWorkflowNodeTypeEnum.HTTP]: 'HTTP 请求',
  [AiWorkflowNodeTypeEnum.CODE]: 'JS 代码',
  [AiWorkflowNodeTypeEnum.AGENT]: 'Agent',
  [AiWorkflowNodeTypeEnum.SEARCH]: '联网搜索',
  [AiWorkflowNodeTypeEnum.LOOP]: '循环',
  [AiWorkflowNodeTypeEnum.CONFIRM]: '人工确认',
  [AiWorkflowNodeTypeEnum.IMAGE]: '生图',
  [AiWorkflowNodeTypeEnum.OCR]: '文字识别',
  [AiWorkflowNodeTypeEnum.ASR]: '语音识别',
  [AiWorkflowNodeTypeEnum.SPEECH]: '语音合成',
  [AiWorkflowNodeTypeEnum.VIDEO]: '生成视频',
  [AiWorkflowNodeTypeEnum.MUSIC]: '生成音乐',
  [AiWorkflowNodeTypeEnum.MINDMAP]: '思维导图',
  [AiWorkflowNodeTypeEnum.MCP]: 'MCP 调用',
  [AiWorkflowNodeTypeEnum.TOOL]: '工具执行',
  [AiWorkflowNodeTypeEnum.INTENT]: '意图识别',
  [AiWorkflowNodeTypeEnum.CHANNEL]: '渠道消息',
  [AiWorkflowNodeTypeEnum.END]: '结束'
} // AI 工作流节点类型的名称；节点类型与画布、代码结构绑定，不做成字典

export const WORKFLOW_CONDITION_DEFAULT_HANDLE = 'default' // 条件节点默认出口的 sourceHandle

/** 条件分支出口的 sourceHandle */
export function toConditionCaseHandle(caseId: string) {
  return `case:${caseId}`
}

export const WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS: Record<string, string[]> = {
  [AiWorkflowNodeTypeEnum.LLM]: ['text', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: ['text', 'chunks', 'degraded'],
  [AiWorkflowNodeTypeEnum.CONDITION]: ['branch'],
  [AiWorkflowNodeTypeEnum.HTTP]: ['statusCode', 'contentType', 'body'],
  [AiWorkflowNodeTypeEnum.AGENT]: ['text', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.SEARCH]: ['text', 'results', 'total'],
  [AiWorkflowNodeTypeEnum.IMAGE]: ['url', 'urls', 'imageId', 'width', 'height'],
  [AiWorkflowNodeTypeEnum.OCR]: ['text', 'ocrId'],
  [AiWorkflowNodeTypeEnum.ASR]: ['text', 'asrId'],
  [AiWorkflowNodeTypeEnum.SPEECH]: ['url', 'speechId', 'format'],
  [AiWorkflowNodeTypeEnum.VIDEO]: ['url', 'videoId', 'duration'],
  [AiWorkflowNodeTypeEnum.MUSIC]: [
    'url',
    'urls',
    'musicId',
    'musicIds',
    'title',
    'coverUrl',
    'duration'
  ],
  [AiWorkflowNodeTypeEnum.MINDMAP]: ['text', 'mindMapId', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.MCP]: ['text', 'json'],
  [AiWorkflowNodeTypeEnum.TOOL]: ['text', 'json'],
  [AiWorkflowNodeTypeEnum.INTENT]: ['branch', 'intent', 'reason'],
  [AiWorkflowNodeTypeEnum.CHANNEL]: ['success']
  // JS 代码：输出为 main 返回的对象，字段由代码决定，见 getWorkflowCodeOutputFields
  // 循环、人工确认：字段由配置决定，见 getWorkflowLoopOutputFields、getWorkflowConfirmOutputFields
  // 大模型、Agent 开启结构化输出时多出 structured.<属性>，见 getWorkflowStructuredOutputFields
} // 各节点可被引用的输出字段，即 {{节点编号.字段}} 中的字段

// ========== 结构化输出（大模型、Agent） ==========

/** 结构化输出：开启后模型只输出符合 JSON Schema 的 JSON 对象，解析结果放在输出的 structured */
export interface WorkflowStructuredOutput {
  enabled?: boolean
  schema?: string // JSON Schema 文本，顶层必须是 object
}

export const WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA = JSON.stringify(
  {
    type: 'object',
    properties: {
      result: {
        type: 'string',
        description: '结果'
      }
    },
    required: ['result']
  },
  null,
  2
) // 结构化输出默认的 JSON Schema

/** 解析结构化输出的 JSON Schema；不是 JSON 对象时为 undefined */
function parseWorkflowStructuredSchema(schema?: string): Record<string, any> | undefined {
  try {
    const result = JSON.parse(schema || '')
    return result && typeof result === 'object' && !Array.isArray(result) ? result : undefined
  } catch {
    return undefined
  }
}

/** 校验结构化输出的 JSON Schema（规则同后端 AiWorkflowStructuredOutputUtils#validateSchema）；通过时返回 undefined */
export function validateWorkflowStructuredSchema(schema?: string): string | undefined {
  if (!schema?.trim()) {
    return 'JSON Schema 不能为空'
  }
  const schemaObj = parseWorkflowStructuredSchema(schema)
  if (!schemaObj) {
    return 'JSON Schema 不是合法的 JSON 对象'
  }
  if (schemaObj.type !== 'object') {
    return 'JSON Schema 顶层的 type 必须是 object'
  }
  const properties = schemaObj.properties
  if (!properties || typeof properties !== 'object' || Object.keys(properties).length === 0) {
    return 'JSON Schema 的 properties 至少需要一个属性'
  }
  const missing = (Array.isArray(schemaObj.required) ? schemaObj.required : []).find(
    (name: string) => !(name in properties)
  )
  return missing === undefined
    ? undefined
    : `JSON Schema 的 required 里的属性(${missing})没有在 properties 定义`
}

/** 大模型、Agent 开启结构化输出时可引用的字段：structured.<Schema 的第一层属性> */
export function getWorkflowStructuredOutputFields(config?: Record<string, any>): string[] {
  const structuredOutput: WorkflowStructuredOutput | undefined = config?.structuredOutput
  if (!structuredOutput?.enabled) {
    return []
  }
  const properties = parseWorkflowStructuredSchema(structuredOutput.schema)?.properties
  return properties && typeof properties === 'object'
    ? Object.keys(properties).map((name) => `structured.${name}`)
    : []
}

// ========== MCP 调用、工具执行、意图识别、渠道消息 ==========

export const WORKFLOW_TOOL_TIMEOUTS: Record<string, { default: number; max: number }> = {
  [AiWorkflowNodeTypeEnum.MCP]: { default: 60, max: 120 },
  [AiWorkflowNodeTypeEnum.TOOL]: { default: 30, max: 60 },
  [AiWorkflowNodeTypeEnum.CHANNEL]: { default: 30, max: 60 }
} // MCP 调用、工具执行、渠道消息的超时秒数：默认值、上限；都不重试

/** MCP 调用：直接调用 MCP 服务的一个工具 */
export interface WorkflowMcpConfig {
  mcpId?: number
  toolName?: string // MCP 服务侧的工具名称，必须在 MCP 的允许清单内
  arguments?: WorkflowNameValue[] // 入参；整串只是一个引用时保留原始类型，文本按工具的入参 Schema 转换
  timeoutSeconds?: number
}

/** 工具：直接执行工具管理里的一个工具 */
export interface WorkflowToolConfig {
  toolId?: number
  arguments?: WorkflowNameValue[]
  timeoutSeconds?: number
}

/** 渠道消息：往发起用户自己的消息渠道推送一条消息 */
export interface WorkflowChannelConfig {
  channelId?: number
  title?: string // 标题，可以包含引用
  content: string // 内容，可以包含引用
  timeoutSeconds?: number
}

export interface WorkflowIntent {
  id: string // 节点内唯一，出边 sourceHandle 为 case:<id>
  name: string // 意图名称
  description?: string // 意图说明，帮助模型区分
}

/** 意图识别：让模型从意图里选一个，按命中的意图走对应的出口 */
export interface WorkflowIntentConfig {
  modelId?: number // 对话模型
  query: string // 识别内容，可以包含引用
  instruction?: string // 补充说明，可以包含引用
  intents: WorkflowIntent[]
  timeoutSeconds?: number // 1 ~ 300，默认 120
  maxRetries?: number // 0 ~ 2，默认 0
}

export const WORKFLOW_INTENT_MAX_COUNT = 20 // 意图个数上限，见后端 AiWorkflowRunGraphValidator.INTENT_MAX_COUNT

/** 生成意图编号：intent_N，N 取当前最大值 + 1 */
export function nextWorkflowIntentId(intents: WorkflowIntent[]): string {
  let max = 0
  intents.forEach((item) => {
    const match = /^intent_(\d+)$/.exec(item.id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `intent_${max + 1}`
}

/** 从入参 JSON Schema 取出入参：名称、类型、说明、是否必填；Schema 为空或不合法时为空数组 */
export function getWorkflowSchemaArguments(
  inputSchema?: string | Record<string, any>
): { name: string; type?: string; description?: string; required: boolean }[] {
  let schema: Record<string, any> | undefined
  try {
    schema = typeof inputSchema === 'string' ? JSON.parse(inputSchema || '{}') : inputSchema
  } catch {
    schema = undefined
  }
  const properties = schema?.properties
  if (!properties || typeof properties !== 'object') {
    return []
  }
  const required: string[] = Array.isArray(schema?.required) ? schema!.required : []
  return Object.keys(properties).map((name) => ({
    name,
    type: typeof properties[name]?.type === 'string' ? properties[name].type : undefined,
    description: properties[name]?.description,
    required: required.includes(name)
  }))
}

// ========== 联网搜索、循环、人工确认、生图 ==========

export interface WorkflowSearchConfig {
  query: string // 搜索内容，可以包含引用
  count?: number // 结果条数 1 ~ 10，默认 5
  summary?: boolean // 是否返回摘要
  timeoutSeconds?: number // 1 ~ 30，默认 15
  maxRetries?: number // 0 ~ 2，默认 0
}

export const WORKFLOW_LOOP_MODES = [
  { value: 'ARRAY', label: '遍历数组' },
  { value: 'COUNT', label: '固定次数' }
] // 循环模式

export interface WorkflowLoopConfig {
  mode: 'ARRAY' | 'COUNT'
  items?: string // ARRAY：要遍历的数组，通常为一个引用，例如 {{start.list}}
  count?: number // COUNT：循环次数，不超过最大轮数
  maxIterations?: number // 最大轮数 1 ~ 100，默认 20
  outputs?: WorkflowNameValue[] // 每轮结束时计算，逐轮收集为数组；值可以引用循环体内的节点
}

export const WORKFLOW_LOOP_ITEM_FIELDS = ['item', 'index'] // 循环体内可引用的循环字段：当前元素、当前轮次（从 0 开始）

/** 循环之后可引用的字段：各输出（数组）与实际轮数 count */
export function getWorkflowLoopOutputFields(config?: Record<string, any>): string[] {
  return [
    ...((config?.outputs || []) as WorkflowNameValue[])
      .map((item) => item.name?.trim())
      .filter((name): name is string => !!name),
    'count'
  ]
}

export const WORKFLOW_CONFIRM_FIELD_TYPES = [
  { value: 'text', label: '单行文本' },
  { value: 'textarea', label: '多行文本' },
  { value: 'number', label: '数字' },
  { value: 'boolean', label: '是 / 否' },
  { value: 'select', label: '单选' }
] // 人工确认的表单字段类型

export interface WorkflowConfirmField {
  name: string // 字段名，也是输出字段
  label?: string // 显示名称，空则用字段名
  type: string // 见 WORKFLOW_CONFIRM_FIELD_TYPES
  required?: boolean
  options?: string[] // 单选的选项
}

export interface WorkflowConfirmConfig {
  message: string // 确认提示，可以包含引用
  fields?: WorkflowConfirmField[]
  timeoutHours?: number // 1 ~ 720，默认 72；超时后运行失败
}

/** 人工确认的输出字段：各表单字段与确认人、确认时间 */
export function getWorkflowConfirmOutputFields(config?: Record<string, any>): string[] {
  return [
    ...((config?.fields || []) as WorkflowConfirmField[])
      .map((item) => item.name?.trim())
      .filter((name): name is string => !!name),
    'confirmUserId',
    'confirmTime'
  ]
}

export const WORKFLOW_IMAGE_MIDJOURNEY_MODES = [
  { value: 20, label: '文生图' },
  { value: 21, label: '图生图' },
  { value: 24, label: '一致性' }
] // 生图：MJ 可选的生成方式

/**
 * 生图：参数名与画图页（AiImageDrawReqVO、AiMidjourneyImagineReqVO）一致，运行时按同一个 VO 校验；
 * prompt、negativePrompt、referenceImageUrls、crefUrl、srefUrl 可以包含引用
 */
export interface WorkflowImageConfig {
  modelId?: number // 图片模型
  prompt: string
  negativePrompt?: string
  referenceImageUrls?: string[] // 每项为地址或引用；引用取到数组时展开
  width?: number
  height?: number
  sizeLevel?: string // Seedream 尺寸档位
  quality?: string | number // OpenAI 画质；MJ 为 --q
  mode?: number // MJ 生成方式，见 WORKFLOW_IMAGE_MIDJOURNEY_MODES
  version?: string // MJ 版本参数，例如 --v 7
  aspectRatio?: string // MJ 比例
  crefUrl?: string // MJ 角色参考
  srefUrl?: string // MJ 风格参考
  timeoutSeconds?: number // 1 ~ 600，默认 300；不重试
}

// ========== 文字识别、语音识别、语音合成、生成视频、生成音乐、思维导图 ==========

export const WORKFLOW_MEDIA_TIMEOUTS: Record<string, { default: number; max: number }> = {
  [AiWorkflowNodeTypeEnum.OCR]: { default: 120, max: 600 },
  [AiWorkflowNodeTypeEnum.ASR]: { default: 120, max: 600 },
  [AiWorkflowNodeTypeEnum.SPEECH]: { default: 300, max: 1800 },
  [AiWorkflowNodeTypeEnum.VIDEO]: { default: 1800, max: 3600 },
  [AiWorkflowNodeTypeEnum.MUSIC]: { default: 600, max: 1800 },
  [AiWorkflowNodeTypeEnum.MINDMAP]: { default: 120, max: 300 }
} // 多媒体节点的超时秒数：默认值、上限；都不重试（每次提交都会计费）

/** 文字识别、语音识别：文件地址为 http(s) 地址或引用，运行时只接受 http(s) */
export interface WorkflowFileRecognizeConfig {
  modelId?: number // 文字识别（OCR）或语音识别（ASR）模型
  fileUrl: string // 图片、音频地址，可以包含引用
  timeoutSeconds?: number
}

/** 语音合成：参数名与语音创作页（AiSpeechGenerateReqVO）一致 */
export interface WorkflowSpeechConfig {
  modelId?: number // 语音模型
  inputText: string // 朗读文本，可以包含引用
  voice: string // 音色
  format: string // 音频格式
  speed?: number // 语速；模型不支持调节时不传
  timeoutSeconds?: number
}

/** 生成视频：参数名与视频创作页（AiVideoGenerateReqVO）一致 */
export interface WorkflowVideoConfig {
  modelId?: number // 视频模型
  type: number // 创作类型，见 AiVideoTypeEnum
  mode?: string // 生成方式（视频生成），见 AiVideoModeEnum
  prompt?: string // 提示词，可以包含引用
  resolution?: string
  ratio?: string
  duration?: number
  options?: Record<string, any> // 其它生成参数，只保留模型支持的
  inputUrls?: Record<string, string[]> // 输入文件：角色 → 地址或引用，引用取到数组时展开
  timeoutSeconds?: number
}

/** 生成音乐：参数名与音乐创作页（AiMusicGenerateReqVO）一致 */
export interface WorkflowMusicConfig {
  modelId?: number // 音乐模型（Suno）
  generateMode: number // 1 灵感模式、2 自定义模式，见 AiMusicGenerateModeEnum
  prompt?: string // 歌曲描述（灵感模式），可以包含引用
  lyric?: string // 歌词（自定义模式），可以包含引用
  tags?: string // 音乐风格，可以包含引用
  title?: string // 歌曲名称（自定义模式），可以包含引用
  makeInstrumental?: boolean // 是否纯音乐
  timeoutSeconds?: number
}

/** 思维导图：复用思维导图创作，提示词可以包含引用 */
export interface WorkflowMindMapConfig {
  modelId?: number // 对话模型
  prompt: string
  timeoutSeconds?: number
}

/** 是否为 http(s) 地址或包含引用：文件地址的保存前校验，引用的实际值在运行时校验 */
function isUrlOrReference(value?: string) {
  return /^https?:\/\//i.test(value?.trim() || '') || (value || '').includes('{{')
}

/** 生成视频：当前创作类型、生成方式必须提供的输入文件角色 */
function getRequiredVideoInputRoles(type: number, mode?: string): string[] {
  if (type !== AiVideoTypeEnum.GENERATE) {
    return getVideoInputRoles(type, mode)
  }
  if (mode === AiVideoModeEnum.IMAGE || mode === AiVideoModeEnum.FIRST_LAST) {
    return getVideoInputRoles(type, mode)
  }
  return []
}

export const WORKFLOW_HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE'] // HTTP 请求方法

export const WORKFLOW_HTTP_BODY_TYPES = [
  { value: 'none', label: '无' },
  { value: 'json', label: 'JSON' },
  { value: 'form', label: '表单' },
  { value: 'text', label: '文本' }
] // HTTP 请求体类型

/** 名称、值对：HTTP 查询参数、请求头、表单字段，JS 代码的输入变量 */
export interface WorkflowNameValue {
  name: string
  value?: string // 可以包含引用
}

export interface WorkflowHttpConfig {
  method: string
  url: string // 协议、主机必须是字面值，路径和查询可以包含引用
  params?: WorkflowNameValue[]
  headers?: WorkflowNameValue[] // 不允许 Host、Connection 等连接控制类请求头
  bodyType?: 'none' | 'json' | 'form' | 'text'
  body?: string // json 时引用按 JSON 值替换，text 时按文本替换
  form?: WorkflowNameValue[] // bodyType 为 form 时使用
  timeoutSeconds?: number // 1 ~ 30，默认 10
  maxRetries?: number // 0 ~ 2，只有 GET 生效
}

export interface WorkflowCodeConfig {
  inputs?: WorkflowNameValue[] // 整串只是一个引用时保留原始类型
  code: string // 须定义 function main(input)
  timeoutSeconds?: number // 1 ~ 5，默认 5
}

export interface WorkflowAgentConfig {
  agentId?: number
  prompt: string // 本次输入的提示，可以包含引用
  structuredOutput?: WorkflowStructuredOutput
  timeoutSeconds?: number // 1 ~ 300，默认 120
}

export const WORKFLOW_CODE_DEFAULT =
  'function main(input) {\n  // input 为输入变量组成的对象，返回对象的字段即节点输出\n  return { result: input.text }\n}' // JS 代码节点默认的代码

/**
 * JS 代码节点的输出字段：取代码中最后一个 return { ... } 的第一层字段名，只用于提示可引用变量；
 * 识别不到时为空，仍可手动填写 {{节点编号.字段}}
 */
export function getWorkflowCodeOutputFields(code?: string): string[] {
  const matches = [...(code || '').matchAll(/return\s*\{([^{}]*)\}/g)]
  const body = matches.length > 0 ? matches[matches.length - 1][1] : ''
  const fields = new Set<string>()
  body.split(',').forEach((part) => {
    const match = /^\s*['"]?([A-Za-z_$][\w$]*)['"]?\s*(?::|$)/.exec(part)
    if (match) {
      fields.add(match[1])
    }
  })
  return [...fields]
}

export interface WorkflowLlmConfig {
  modelId?: number // 对话模型编号
  systemPrompt?: string
  userPrompt: string
  temperature?: number // 0 ~ 2，空则用模型配置
  maxTokens?: number // 正整数，空则用模型配置
  structuredOutput?: WorkflowStructuredOutput
  timeoutSeconds?: number // 1 ~ 300，默认 120
  maxRetries?: number // 0 ~ 2，默认 0
}

export interface WorkflowKnowledgeConfig {
  knowledgeId?: number
  query: string
  topK?: number // 1 ~ 20，空则用知识库配置
  similarityThreshold?: number // 0 ~ 1，空则用知识库配置
  retrievalMode?: 'VECTOR' | 'KEYWORD' | 'HYBRID' // 空则用知识库配置
  timeoutSeconds?: number // 1 ~ 60，默认 30
  maxRetries?: number // 0 ~ 2，默认 0
}

export interface WorkflowCondition {
  left: string
  operator: string
  right?: string
}

export interface WorkflowConditionCase {
  id: string // 节点内唯一，出边 sourceHandle 为 case:<id>
  logic?: 'AND' | 'OR'
  conditions: WorkflowCondition[]
}

export interface WorkflowConditionConfig {
  cases: WorkflowConditionCase[]
}

/**
 * 条件运算符
 *
 * unary 为 true 时不需要右值，numeric 为 true 时两边必须是数字；带表单校验元数据，不做成字典
 */
export const WORKFLOW_CONDITION_OPERATORS = [
  { value: 'EQ', label: '等于' },
  { value: 'NE', label: '不等于' },
  { value: 'GT', label: '大于', numeric: true },
  { value: 'GTE', label: '大于等于', numeric: true },
  { value: 'LT', label: '小于', numeric: true },
  { value: 'LTE', label: '小于等于', numeric: true },
  { value: 'CONTAINS', label: '包含' },
  { value: 'NOT_CONTAINS', label: '不包含' },
  { value: 'STARTS_WITH', label: '开头是' },
  { value: 'ENDS_WITH', label: '结尾是' },
  { value: 'EMPTY', label: '为空', unary: true },
  { value: 'NOT_EMPTY', label: '不为空', unary: true }
]

/** 是否为一元运算符（为空、不为空）：不需要右值，表单隐藏右值输入框 */
export function isUnaryConditionOperator(operator?: string) {
  return WORKFLOW_CONDITION_OPERATORS.some((item) => item.value === operator && item.unary)
}

/** 是否为数值比较运算符（大于、小于等）：保存前要求填写右值 */
function isNumericConditionOperator(operator?: string) {
  return WORKFLOW_CONDITION_OPERATORS.some((item) => item.value === operator && item.numeric)
}

/** 生成条件：默认等于 */
export function createWorkflowCondition(): WorkflowCondition {
  return {
    left: '',
    operator: 'EQ',
    right: ''
  }
}

/** 生成分支编号：case_N，N 取当前最大值 + 1 */
export function nextConditionCaseId(cases: WorkflowConditionCase[]): string {
  let max = 0
  cases.forEach((item) => {
    const match = /^case_(\d+)$/.exec(item.id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `case_${max + 1}`
}

/** 新节点的默认配置 */
export function createWorkflowNodeConfig(type: string): Record<string, any> {
  if (type === AiWorkflowNodeTypeEnum.LLM) {
    return {
      modelId: undefined,
      systemPrompt: '',
      userPrompt: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    return {
      knowledgeId: undefined,
      query: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.CONDITION) {
    return {
      cases: [{ id: 'case_1', logic: 'AND', conditions: [createWorkflowCondition()] }]
    }
  }
  if (type === AiWorkflowNodeTypeEnum.HTTP) {
    return {
      method: 'GET',
      url: '',
      params: [],
      headers: [],
      bodyType: 'none',
      body: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.CODE) {
    return {
      inputs: [{ name: 'text', value: '' }],
      code: WORKFLOW_CODE_DEFAULT
    }
  }
  if (type === AiWorkflowNodeTypeEnum.AGENT) {
    return {
      agentId: undefined,
      prompt: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.SEARCH) {
    return {
      query: '',
      count: 5
    }
  }
  if (type === AiWorkflowNodeTypeEnum.LOOP) {
    return {
      mode: 'ARRAY',
      items: '',
      maxIterations: 20,
      outputs: []
    }
  }
  if (type === AiWorkflowNodeTypeEnum.CONFIRM) {
    return {
      message: '',
      fields: [{ name: 'approved', label: '是否通过', type: 'boolean', required: true }]
    }
  }
  if (type === AiWorkflowNodeTypeEnum.IMAGE) {
    return {
      modelId: undefined,
      prompt: '',
      referenceImageUrls: []
    }
  }
  if (type === AiWorkflowNodeTypeEnum.OCR || type === AiWorkflowNodeTypeEnum.ASR) {
    return {
      modelId: undefined,
      fileUrl: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.SPEECH) {
    return {
      modelId: undefined,
      inputText: '',
      voice: '',
      format: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.VIDEO) {
    return {
      modelId: undefined,
      type: AiVideoTypeEnum.GENERATE,
      mode: AiVideoModeEnum.TEXT,
      prompt: '',
      options: {},
      inputUrls: {}
    }
  }
  if (type === AiWorkflowNodeTypeEnum.MUSIC) {
    return {
      modelId: undefined,
      generateMode: AiMusicGenerateModeEnum.INSPIRATION,
      prompt: '',
      makeInstrumental: false
    }
  }
  if (type === AiWorkflowNodeTypeEnum.MINDMAP) {
    return {
      modelId: undefined,
      prompt: ''
    }
  }
  if (type === AiWorkflowNodeTypeEnum.MCP) {
    return {
      mcpId: undefined,
      toolName: undefined,
      arguments: []
    }
  }
  if (type === AiWorkflowNodeTypeEnum.TOOL) {
    return {
      toolId: undefined,
      arguments: []
    }
  }
  if (type === AiWorkflowNodeTypeEnum.INTENT) {
    return {
      modelId: undefined,
      query: '',
      instruction: '',
      intents: [
        {
          id: 'intent_1',
          name: '',
          description: ''
        }
      ]
    }
  }
  if (type === AiWorkflowNodeTypeEnum.CHANNEL) {
    return {
      channelId: undefined,
      title: '',
      content: ''
    }
  }
  return {}
}

/** 生成节点编号：{type}_N，N 取当前最大值 + 1 */
export function nextWorkflowNodeId(type: string, ids: string[]): string {
  const pattern = new RegExp(`^${type}_(\\d+)$`)
  let max = 0
  ids.forEach((id) => {
    const match = pattern.exec(id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `${type}_${max + 1}`
}

/** 是否按出口路由的节点（条件分支、意图识别）：每个出口只能连一条线，同后端 AiWorkflowRunGraph#isRouteNode */
export function isWorkflowRouteNode(type?: string) {
  return type === AiWorkflowNodeTypeEnum.CONDITION || type === AiWorkflowNodeTypeEnum.INTENT
}

/** 条件分支、意图识别的出边端口：各分支（意图）+ 默认（其它意图）；其它类型为空数组 */
export function getWorkflowRouteHandles(type: string, config?: Record<string, any>) {
  if (type === AiWorkflowNodeTypeEnum.CONDITION) {
    const cases: WorkflowConditionCase[] = config?.cases || []
    return [
      ...cases.map((item, index) => ({
        id: toConditionCaseHandle(item.id),
        label: `分支 ${index + 1}`
      })),
      { id: WORKFLOW_CONDITION_DEFAULT_HANDLE, label: '默认' }
    ]
  }
  if (type === AiWorkflowNodeTypeEnum.INTENT) {
    const intents: WorkflowIntent[] = config?.intents || []
    return [
      ...intents.map((item, index) => ({
        id: toConditionCaseHandle(item.id),
        label: item.name?.trim() || `意图 ${index + 1}`
      })),
      { id: WORKFLOW_CONDITION_DEFAULT_HANDLE, label: '其它意图' }
    ]
  }
  return []
}

/** 从工作流详情、版本响应中只取出图引用资源的名称，用于节点摘要 */
export function pickWorkflowResourceNames(data: AiWorkflowResourceNames): AiWorkflowResourceNames {
  return {
    models: data.models,
    agents: data.agents,
    knowledges: data.knowledges,
    mcps: data.mcps,
    tools: data.tools,
    channels: data.channels
  }
}

/** 节点卡片上的配置摘要；names 中查不到的资源显示类型 + 编号 */
function summarizeWorkflowExtraNode(
  type: string,
  config: Record<string, any>,
  names?: AiWorkflowResourceNames
): string {
  if (type === AiWorkflowNodeTypeEnum.LLM) {
    if (!config.modelId) {
      return '未选择模型'
    }
    const model = names?.models?.[config.modelId] || `模型 #${config.modelId}`
    return `${model}：${config.userPrompt || '未填写提示词'}`
  }
  if (type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    if (!config.knowledgeId) {
      return '未选择知识库'
    }
    const name = names?.knowledges?.[config.knowledgeId] || `知识库 #${config.knowledgeId}`
    return `${name}：${config.query || '未填写查询'}`
  }
  if (type === AiWorkflowNodeTypeEnum.CONDITION) {
    return `${(config.cases || []).length} 个分支 + 默认`
  }
  if (type === AiWorkflowNodeTypeEnum.HTTP) {
    return `${config.method || 'GET'} ${config.url || '未填写地址'}`
  }
  if (type === AiWorkflowNodeTypeEnum.CODE) {
    const inputNames = (config.inputs || []).map((item: WorkflowNameValue) => item.name)
    return inputNames.length > 0 ? `输入：${inputNames.join('、')}` : '无输入变量'
  }
  if (type === AiWorkflowNodeTypeEnum.AGENT) {
    if (!config.agentId) {
      return '未选择 Agent'
    }
    const name = names?.agents?.[config.agentId] || `Agent #${config.agentId}`
    return `${name}：${config.prompt || '未填写输入提示'}`
  }
  if (type === AiWorkflowNodeTypeEnum.SEARCH) {
    return config.query || '未填写搜索内容'
  }
  if (type === AiWorkflowNodeTypeEnum.LOOP) {
    const max = config.maxIterations || 20
    return config.mode === 'COUNT'
      ? `固定 ${config.count || '?'} 次（最多 ${max} 轮）`
      : `遍历 ${config.items || '未填写数组'}（最多 ${max} 轮）`
  }
  if (type === AiWorkflowNodeTypeEnum.CONFIRM) {
    const count = (config.fields || []).length
    return `${config.message || '未填写确认提示'}${count > 0 ? `（${count} 个字段）` : ''}`
  }
  if (type === AiWorkflowNodeTypeEnum.IMAGE) {
    if (!config.modelId) {
      return '未选择模型'
    }
    const model = names?.models?.[config.modelId] || `模型 #${config.modelId}`
    return `${model}：${config.prompt || '未填写提示词'}`
  }
  if (type === AiWorkflowNodeTypeEnum.MCP) {
    if (!config.mcpId) {
      return '未选择 MCP 服务'
    }
    const name = names?.mcps?.[config.mcpId] || `MCP #${config.mcpId}`
    return `${name}：${config.toolName || '未选择工具'}`
  }
  if (type === AiWorkflowNodeTypeEnum.TOOL) {
    return config.toolId ? names?.tools?.[config.toolId] || `工具 #${config.toolId}` : '未选择工具'
  }
  if (type === AiWorkflowNodeTypeEnum.INTENT) {
    return `${(config.intents || []).length} 个意图 + 其它意图`
  }
  if (type === AiWorkflowNodeTypeEnum.CHANNEL) {
    if (!config.channelId) {
      return '未选择消息渠道'
    }
    const name = names?.channels?.[config.channelId] || `渠道 #${config.channelId}`
    return `${name}：${config.title || config.content || '未填写内容'}`
  }
  const mediaSummary = summarizeWorkflowMediaNode(type, config)
  if (mediaSummary !== undefined) {
    if (!config.modelId) {
      return '未选择模型'
    }
    const model = names?.models?.[config.modelId] || `模型 #${config.modelId}`
    return `${model}：${mediaSummary}`
  }
  return ''
}

/** 多媒体节点的配置摘要（不含模型）；不是多媒体节点时为 undefined */
function summarizeWorkflowMediaNode(type: string, config: Record<string, any>): string | undefined {
  if (type === AiWorkflowNodeTypeEnum.OCR || type === AiWorkflowNodeTypeEnum.ASR) {
    return config.fileUrl || '未填写文件地址'
  }
  if (type === AiWorkflowNodeTypeEnum.SPEECH) {
    return config.inputText || '未填写朗读文本'
  }
  if (type === AiWorkflowNodeTypeEnum.VIDEO) {
    if (config.type === AiVideoTypeEnum.AVATAR) {
      return '数字人口播'
    }
    if (config.type === AiVideoTypeEnum.MOTION) {
      return '动作模仿'
    }
    return config.prompt || '未填写提示词'
  }
  if (type === AiWorkflowNodeTypeEnum.MUSIC) {
    return config.generateMode === AiMusicGenerateModeEnum.CUSTOM
      ? config.title || '未填写歌曲名称'
      : config.prompt || '未填写歌曲描述'
  }
  if (type === AiWorkflowNodeTypeEnum.MINDMAP) {
    return config.prompt || '未填写主题'
  }
  return undefined
}

/** 节点名称：优先 data.name，否则用类型名称 */
export function getWorkflowNodeLabel(node: { type: string; data?: { name?: string } }) {
  return node.data?.name?.trim() || AiWorkflowNodeTypeLabels[node.type] || node.type
}

/** 全部节点类型的配置摘要，用于编辑画布与运行回放、版本预览等只读画布 */
export function summarizeWorkflowNode(
  type: string,
  config: Record<string, any> = {},
  resourceNames?: AiWorkflowResourceNames
): string {
  if (type === AiWorkflowNodeTypeEnum.START) {
    const names = (config.parameters || [])
      .map((item: { name?: string }) => item.name?.trim())
      .filter((name?: string) => !!name)
    return names.length > 0 ? `参数：${names.join('、')}` : '无参数'
  }
  if (type === AiWorkflowNodeTypeEnum.TEMPLATE) {
    return config.template || '未填写模板'
  }
  if (type === AiWorkflowNodeTypeEnum.END) {
    const names = (config.outputs || []).map((item: { name: string }) => item.name)
    return names.length > 0 ? `输出：${names.join('、')}` : '未配置输出'
  }
  return summarizeWorkflowExtraNode(type, config, resourceNames)
}

/** 保存前的基础校验；引用、连线等完整校验由后端 validate 负责。通过时返回 undefined */
export function validateWorkflowExtraNode(node: {
  id: string
  type: string
  data: { config: Record<string, any> }
}): string | undefined {
  const config = node.data.config || {}
  if (node.type === AiWorkflowNodeTypeEnum.LLM) {
    if (!config.modelId) {
      return `大模型节点(${node.id})未选择模型`
    }
    if (!config.userPrompt?.trim()) {
      return `大模型节点(${node.id})的用户提示词不能为空`
    }
    if (config.structuredOutput?.enabled) {
      const error = validateWorkflowStructuredSchema(config.structuredOutput.schema)
      if (error) {
        return `大模型节点(${node.id})结构化输出的 ${error}`
      }
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    if (!config.knowledgeId) {
      return `知识检索节点(${node.id})未选择知识库`
    }
    if (!config.query?.trim()) {
      return `知识检索节点(${node.id})的查询内容不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.CONDITION) {
    const cases: WorkflowConditionCase[] = config.cases || []
    if (cases.length === 0) {
      return `条件节点(${node.id})至少需要一个分支`
    }
    for (const [index, item] of cases.entries()) {
      if (!item.conditions?.length) {
        return `条件节点(${node.id})的分支 ${index + 1} 至少需要一个条件`
      }
      for (const condition of item.conditions) {
        if (!condition.left?.trim()) {
          return `条件节点(${node.id})的分支 ${index + 1} 存在未填写的左值`
        }
        // 等于、包含等允许与空串比较；数值比较必须有右值
        if (isNumericConditionOperator(condition.operator) && !condition.right?.trim()) {
          return `条件节点(${node.id})的分支 ${index + 1} 数值比较缺少右值`
        }
      }
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.HTTP) {
    if (!/^https?:\/\//i.test(config.url?.trim() || '')) {
      return `HTTP 请求节点(${node.id})的地址必须以 http:// 或 https:// 开头`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.CODE) {
    if (!/function\s+main\s*\(/.test(config.code || '')) {
      return `JS 代码节点(${node.id})必须定义 function main(input)`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.AGENT) {
    if (!config.agentId) {
      return `Agent 节点(${node.id})未选择 Agent`
    }
    if (!config.prompt?.trim()) {
      return `Agent 节点(${node.id})的输入提示不能为空`
    }
    if (config.structuredOutput?.enabled) {
      const error = validateWorkflowStructuredSchema(config.structuredOutput.schema)
      if (error) {
        return `Agent 节点(${node.id})结构化输出的 ${error}`
      }
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.SEARCH) {
    if (!config.query?.trim()) {
      return `联网搜索节点(${node.id})的搜索内容不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.LOOP) {
    if (config.mode === 'COUNT' ? !config.count : !config.items?.trim()) {
      return config.mode === 'COUNT'
        ? `循环节点(${node.id})的循环次数不能为空`
        : `循环节点(${node.id})的循环数组不能为空`
    }
    if ((config.outputs || []).some((item: WorkflowNameValue) => !item.name?.trim())) {
      return `循环节点(${node.id})的输出名称不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.CONFIRM) {
    if (!config.message?.trim()) {
      return `人工确认节点(${node.id})的确认提示不能为空`
    }
    for (const field of (config.fields || []) as WorkflowConfirmField[]) {
      if (!field.name?.trim()) {
        return `人工确认节点(${node.id})存在未填写名称的表单字段`
      }
      if (field.type === 'select' && !field.options?.length) {
        return `人工确认节点(${node.id})的单选字段(${field.name})至少需要一个选项`
      }
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.IMAGE) {
    if (!config.modelId) {
      return `生图节点(${node.id})未选择模型`
    }
    if (!config.prompt?.trim()) {
      return `生图节点(${node.id})的提示词不能为空`
    }
  } else if (WORKFLOW_MEDIA_TIMEOUTS[node.type]) {
    return validateWorkflowMediaNode(node.id, node.type, config)
  } else {
    return validateWorkflowToolNode(node.id, node.type, config)
  }
  return undefined
}

/** MCP 调用、工具执行、意图识别、渠道消息的保存前校验：只校验必填；其它类型返回 undefined */
function validateWorkflowToolNode(
  id: string,
  type: string,
  config: Record<string, any>
): string | undefined {
  const label = `${AiWorkflowNodeTypeLabels[type]}节点(${id})`
  if (type === AiWorkflowNodeTypeEnum.MCP) {
    if (!config.mcpId) {
      return `${label}未选择 MCP 服务`
    }
    if (!config.toolName) {
      return `${label}未选择工具`
    }
  } else if (type === AiWorkflowNodeTypeEnum.TOOL) {
    if (!config.toolId) {
      return `${label}未选择工具`
    }
  } else if (type === AiWorkflowNodeTypeEnum.CHANNEL) {
    if (!config.channelId) {
      return `${label}未选择消息渠道`
    }
    if (!config.content?.trim()) {
      return `${label}的消息内容不能为空`
    }
  } else if (type === AiWorkflowNodeTypeEnum.INTENT) {
    if (!config.modelId) {
      return `${label}未选择模型`
    }
    if (!config.query?.trim()) {
      return `${label}的识别内容不能为空`
    }
    const intents: WorkflowIntent[] = config.intents || []
    if (intents.length === 0) {
      return `${label}至少需要一个意图`
    }
    const names = intents.map((item) => item.name?.trim())
    if (names.some((name) => !name)) {
      return `${label}存在未填写名称的意图`
    }
    if (new Set(names).size !== names.length) {
      return `${label}的意图名称不能重复`
    }
  } else {
    return undefined
  }
  if ((config.arguments || []).some((item: WorkflowNameValue) => !item.name?.trim())) {
    return `${label}存在未填写名称的入参`
  }
  return undefined
}

/** 多媒体节点的保存前校验：只校验必填，参数取值由后端按创作页的请求、模型校验 */
function validateWorkflowMediaNode(
  id: string,
  type: string,
  config: Record<string, any>
): string | undefined {
  const label = `${AiWorkflowNodeTypeLabels[type]}节点(${id})`
  if (!config.modelId) {
    return `${label}未选择模型`
  }
  if (type === AiWorkflowNodeTypeEnum.OCR || type === AiWorkflowNodeTypeEnum.ASR) {
    if (!config.fileUrl?.trim()) {
      return `${label}的文件地址不能为空`
    }
    if (!isUrlOrReference(config.fileUrl)) {
      return `${label}的文件地址必须以 http:// 或 https:// 开头，或使用引用`
    }
  } else if (type === AiWorkflowNodeTypeEnum.SPEECH) {
    if (!config.inputText?.trim()) {
      return `${label}的朗读文本不能为空`
    }
    if (!config.voice?.trim()) {
      return `${label}的音色不能为空`
    }
    if (!config.format) {
      return `${label}的音频格式不能为空`
    }
  } else if (type === AiWorkflowNodeTypeEnum.VIDEO) {
    const videoType = config.type ?? AiVideoTypeEnum.GENERATE
    if (
      videoType === AiVideoTypeEnum.GENERATE &&
      (config.mode || AiVideoModeEnum.TEXT) === AiVideoModeEnum.TEXT &&
      !config.prompt?.trim()
    ) {
      return `${label}的提示词不能为空`
    }
    for (const role of getRequiredVideoInputRoles(videoType, config.mode)) {
      const urls: string[] = config.inputUrls?.[role] || []
      if (!urls.some((url) => url?.trim())) {
        return `${label}的${VIDEO_ROLE_LABELS[role] || role}不能为空`
      }
    }
  } else if (type === AiWorkflowNodeTypeEnum.MUSIC) {
    if (config.generateMode === AiMusicGenerateModeEnum.CUSTOM) {
      if (!config.title?.trim()) {
        return `${label}的歌曲名称不能为空`
      }
      if (!config.makeInstrumental && !config.lyric?.trim()) {
        return `${label}的歌词不能为空`
      }
    } else if (!config.prompt?.trim()) {
      return `${label}的歌曲描述不能为空`
    }
  } else if (type === AiWorkflowNodeTypeEnum.MINDMAP) {
    if (!config.prompt?.trim()) {
      return `${label}的主题不能为空`
    }
  }
  return undefined
}
