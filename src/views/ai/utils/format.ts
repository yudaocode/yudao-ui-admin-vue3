import type { AiAutomationLogRespVO } from '@/api/ai/automation'
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { AiSessionMessageRespVO, SessionMessageChunk } from '@/api/ai/session/message'
import type { AiSpeechRespVO } from '@/api/ai/creation/speech'
import type { AiVideoRespVO } from '@/api/ai/creation/video'

import dayjs from 'dayjs'

import {
  DICT_TYPE,
  AI_REASONING_LEVEL_LABELS,
  AiAutomationLogStatusEnum,
  AiMcpTransportEnum,
  AiPptLanguageEnum,
  AiSessionMessagePartTypeEnum
} from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

import { SPEECH_PLATFORM_CONFIGS } from './speech'
import { VIDEO_OPTION_LABELS } from './video'

const UNKNOWN_USAGE_TEXT = '未取得'

/** 格式化 Token 数：null 表示未知，显示未取得；真实 0 显示 0 */
export function formatTokenCount(value?: number | null) {
  return value === null || value === undefined ? UNKNOWN_USAGE_TEXT : value.toLocaleString()
}

/** 格式化 PPT 语言 */
export function formatPptLanguage(language?: string) {
  return language === AiPptLanguageEnum.EN ? 'English' : '中文'
}

/** Token 缩写：≥100 万显示 M（2 位小数），≥1 万显示 K（1 位小数），更小的数交给 formatSmall */
function abbreviateTokens(value: number, formatSmall: (value: number) => string) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }
  return formatSmall(value)
}

// ========== 【AI 首页】相关 ==========

/** 格式化首页的最近时间：刚刚、x 分钟前、今天、昨天、月-日 */
export function formatHomeRecentTime(time?: Date | number | string) {
  if (!time) {
    return ''
  }
  const date = dayjs(time)
  if (!date.isValid()) {
    return ''
  }
  const now = dayjs()
  const minutes = now.diff(date, 'minute')
  if (minutes < 1) {
    return '刚刚'
  }
  if (minutes < 60) {
    return `${minutes} 分钟前`
  }
  if (date.isSame(now, 'day')) {
    return `今天 ${date.format('HH:mm')}`
  }
  if (date.isSame(now.subtract(1, 'day'), 'day')) {
    return `昨天 ${date.format('HH:mm')}`
  }
  return date.format(date.isSame(now, 'year') ? 'MM-DD HH:mm' : 'YYYY-MM-DD')
}

/** 格式化首页的 Token：未知时为空，较大时缩写，较小时带千分位 */
export function formatHomeTokens(value?: number | null) {
  if (value === undefined || value === null) {
    return ''
  }
  return abbreviateTokens(value, (small) => small.toLocaleString())
}

/** 格式化首页较上一周期的变化：没有变化时为持平；上一周期为 0 时无法计算比例，展示差值 */
export function formatHomeDelta(current: number, previous: number, percent: boolean) {
  const diff = current - previous
  if (diff === 0) {
    return '持平'
  }
  const sign = diff > 0 ? '+' : ''
  if (percent && previous > 0) {
    return `${sign}${((diff / previous) * 100).toFixed(1)}%`
  }
  return `${sign}${diff.toLocaleString()}`
}

/** 格式化首页的 Agent 名称：当前不可用的 Agent 不返回原名称，显示编号 */
export function formatHomeAgentName(name: string | undefined, agentId: number) {
  return name || `Agent#${agentId}`
}

/** 格式化 Agent 头像占位文字：没有头像时取名称首字 */
export function formatAgentAvatarText(name?: string) {
  return (name || 'A').trim().charAt(0).toUpperCase()
}

// ========== 【用量分析】相关 ==========

/** 格式化用量数量：缺失时为空，不把未知当 0 */
export function formatUsageCount(value?: number | null) {
  return value === undefined || value === null ? '' : String(value)
}

/** 格式化用量 Token：未知时为空，较大时缩写，较小时不带千分位 */
export function formatUsageTokens(value?: number | null) {
  if (value === undefined || value === null) {
    return ''
  }
  return abbreviateTokens(value, String)
}

/**
 * 格式化用量百分比（0~100）：最多 1 位小数，如 37.5%、40%；缺失或非有限值为空，显式 0 显示 0%；
 * 非零但不足 0.1% 显示 <0.1%，接近但不足 100% 显示 >99.9%，避免四舍五入成 0% / 100%
 */
export function formatUsageRate(value?: number | null) {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return ''
  }
  if (value > 0 && value < 0.1) {
    return '<0.1%'
  }
  if (value > 99.9 && value < 100) {
    return '>99.9%'
  }
  return `${Number(value.toFixed(1))}%`
}

/** 格式化用量的缓存覆盖说明：覆盖样本 / 可统计请求，缺失的请求不进分母；样本数缺失时返回空串 */
export function formatUsageCacheCoverage(row?: {
  cacheCoveredRequestCount?: number
  cacheEligibleRequestCount?: number
}) {
  const covered = row?.cacheCoveredRequestCount
  const eligible = row?.cacheEligibleRequestCount
  if (covered === undefined || covered === null || eligible === undefined || eligible === null) {
    return ''
  }
  if (!covered) {
    return `无覆盖样本（可统计 ${eligible} 条）`
  }
  const missing = eligible - covered
  return `覆盖样本 ${covered} / ${eligible} 条${missing > 0 ? `，缺失 ${missing} 条不进分母` : ''}`
}

// ========== 【会话明细】相关 ==========

/** 格式化会话消息的 Token：未知时为空（区别于 formatTokenCount 的「未取得」），真实 0 显示 0 */
export function formatSessionMessageTokens(value?: number | null) {
  return value === undefined || value === null ? '' : formatTokenCount(value)
}

/** 格式化会话消息的附加信息：思考、工具、引用只给数量，附件只给文件名 */
export function formatSessionMessageExtraText(message: AiSessionMessageRespVO) {
  const countPart = (type: string) =>
    (message.parts || []).filter((part) => part.type === type).length
  const partLabel = (type: string) =>
    getDictLabel(DICT_TYPE.AI_SESSION_MESSAGE_PART_TYPE, type) || type // 片段类型文案，取自字典
  // 思考、工具调用是消息片段类型，走字典；知识引用、联网来源、附件不是片段类型，没有对应字典，保留摘要文案
  const counts: [string, number][] = [
    [
      partLabel(AiSessionMessagePartTypeEnum.REASONING),
      countPart(AiSessionMessagePartTypeEnum.REASONING)
    ],
    [partLabel(AiSessionMessagePartTypeEnum.TOOL), countPart(AiSessionMessagePartTypeEnum.TOOL)],
    ['知识引用', message.chunks?.length || 0],
    ['联网来源', message.webSearchPages?.length || 0]
  ]
  const texts = counts.filter(([, count]) => count > 0).map(([label, count]) => `${label} ${count}`)
  if (message.attachments?.length) {
    texts.push(`附件：${message.attachments.map((attachment) => attachment.name).join('、')}`)
  }
  return texts.join(' · ')
}

/** 获得会话消息的知识引用文案：全部带知识库编号时按知识库计数，否则按引用条数计数；没有引用时为空 */
export function getSessionKnowledgeLabel(chunks?: SessionMessageChunk[]) {
  const list = chunks || []
  if (list.length === 0) {
    return ''
  }
  if (list.some((chunk) => chunk.knowledgeId == null)) {
    return `${list.length} 条知识引用`
  }
  return `${new Set(list.map((chunk) => chunk.knowledgeId)).size} 个知识库`
}

// ========== 【音乐】相关 ==========

/** 音乐名称为空时的展示文案 */
export function getMusicTitle(title?: string | null): string {
  return title || '未命名歌曲'
}

// ========== 【MCP】相关 ==========

/** 获得 MCP 服务地址：本地进程没有地址（启动命令在编辑表单回显）；地址由接口去除查询参数后返回 */
export function formatMcpDisplayUrl(mcp: Pick<AiMcpRespVO, 'transport' | 'url'>): string {
  return mcp.transport === AiMcpTransportEnum.STDIO ? '本地进程' : (mcp.url ?? '')
}

// ========== 【思考配置】相关 ==========

/** 获得思考档位的展示名 */
export function getReasoningLevelLabel(level?: string) {
  if (!level) {
    return ''
  }
  // 只认自有属性，避免 constructor、__proto__ 等档位值读到 Object 原型上的属性
  return Object.prototype.hasOwnProperty.call(AI_REASONING_LEVEL_LABELS, level)
    ? AI_REASONING_LEVEL_LABELS[level]
    : level
}

// ========== 【视频】相关 ==========

/** 格式化生成参数：分辨率、比例、时长与其它参数一起展示，只展示有值的 */
export function formatVideoOptions(video: AiVideoRespVO) {
  const params = {
    resolution: video.resolution,
    ratio: video.ratio,
    duration: video.duration,
    ...video.options
  }
  const text = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => {
      const display = typeof value === 'boolean' ? (value ? '是' : '否') : value
      return `${VIDEO_OPTION_LABELS[key] || key}：${display}`
    })
    .join('；')
  return text
}

// ========== 【语音】相关 ==========

/** 音频格式的展示名字 */
export function getSpeechFormatLabel(format?: string) {
  return format === 'ogg_opus' ? 'OGG Opus' : (format || '').toUpperCase()
}

/** 语速：保留 2 位小数，去掉末尾的 0 */
export function formatSpeechSpeed(speed?: number) {
  return `${Number((speed ?? 1).toFixed(2))}x`
}

/** 音色名字：推荐音色显示名字，其它显示音色本身 */
export function getSpeechVoiceLabel(speech: AiSpeechRespVO) {
  const voices = SPEECH_PLATFORM_CONFIGS[speech.platform]?.voices || []
  const voice = voices.find((item) => item.value === speech.voice)
  return voice ? `${voice.name}（${voice.value}）` : (speech.voice ?? '')
}

// ========== 【工作流】相关 ==========

/** 工作流输入输出：为空返回空串，字符串原样展示，其它格式化为 JSON */
export function formatWorkflowJson(value: unknown) {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  return JSON.stringify(value, null, 2)
}

// ========== 【定时任务】相关 ==========

/** 定时任务执行结果摘要：失败时失败原因在前、已有的输出摘要在后，其它状态显示输出摘要 */
export function formatAutomationLogSummary(log: AiAutomationLogRespVO) {
  if (log.status === AiAutomationLogStatusEnum.FAILED) {
    return [log.errorMessage, log.outputSummary].filter(Boolean).join('\n\n')
  }
  return log.outputSummary ?? ''
}
