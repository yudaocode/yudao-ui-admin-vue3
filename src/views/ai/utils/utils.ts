/**
 * Created by 芋道源码
 *
 * AI 枚举类
 *
 * 问题：为什么不放在 src/utils/common-utils.ts 呢？
 * 回答：主要 AI 是可选模块，考虑到独立、解耦，所以放在了 /views/ai/utils/common-utils.ts
 */
import {
  AiMcpTransportEnum,
  AiReasoningLevelLabels,
  AiSessionMessagePartTypeEnum
} from '@/views/ai/utils/constants'
import { ModelReasoningConfigVO } from '@/api/ai/model'
import { Mcp } from '@/api/ai/mcp'
import type {
  SessionMessage,
  SessionMessageChunk,
  SessionMessageWebPage
} from '@/api/ai/session/message'

/**  判断字符串是否包含中文  */
export const hasChinese = (str: string) => {
  return /[\u4e00-\u9fa5]/.test(str)
}

// ========== 【思考配置】相关 ==========

/** 获得思考档位的展示名 */
// TODO @AI：是不是要拆分出 reasoning.ts？
export const getReasoningLevelLabel = (level?: string) => {
  if (!level) {
    return ''
  }
  // 只认自有属性，避免 constructor、__proto__ 等档位值读到 Object 原型上的属性
  return Object.prototype.hasOwnProperty.call(AiReasoningLevelLabels, level)
    ? AiReasoningLevelLabels[level]
    : level
}

/** 获得模型配置的思考档位：按配置顺序，含 off；未配置时为空数组 */
export const getReasoningLevels = (config?: ModelReasoningConfigVO) => {
  return (config?.levels || []).map((item) => item.level)
}

/** 计算思考档位：选中的档位在模型配置中时使用，否则用默认档位；未配置档位时返回 undefined，请求不带 reasoningLevel */
export const resolveReasoningLevel = (config?: ModelReasoningConfigVO, selected?: string) => {
  const levels = getReasoningLevels(config)
  if (levels.length === 0) {
    return undefined
  }
  if (selected && levels.includes(selected)) {
    return selected
  }
  const defaultLevel = config?.defaultLevel
  return defaultLevel && levels.includes(defaultLevel) ? defaultLevel : levels[0]
}

// ========== 【音乐】相关 ==========

/** 格式化音乐时长（秒）为 mm:ss；为空时返回 - */
// TODO @AI：是不是要拆分出音乐；
export const formatMusicDuration = (seconds?: number | null): string => {
  if (seconds === undefined || seconds === null || Number.isNaN(seconds)) {
    return '-'
  }
  const total = Math.max(0, Math.floor(seconds))
  const minute = Math.floor(total / 60)
  const second = total % 60
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
}

/** 音乐名称为空时的展示文案 */
export const getMusicTitle = (title?: string | null): string => title || '未命名歌曲'

// ========== 【MCP】相关 ==========

// TODO @AI：是不是要拆分出 mpc？
/** 获得 MCP 服务地址：本地进程没有地址（启动命令在编辑表单回显）；地址由接口去除查询参数后返回 */
export const formatMcpDisplayUrl = (mcp: Pick<Mcp, 'transport' | 'url'>): string =>
  mcp.transport === AiMcpTransportEnum.STDIO ? '本地进程' : mcp.url || '-'

// ========== 【会话】相关 ==========

/** AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态 */
// TODO DONE @AI：要不要拿到 api 里？（不拿：errorMessage、interrupted 是页面接收 SSE 时产生的临时状态，后端 AiSessionMessageRespVO 没有这两个字段，放进 API 类型会被误认为接口字段）
// TODO DONE @AI：那拿到 utils 里噶；
export interface AiSessionMessageItem extends SessionMessage {
  errorMessage?: string // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
}

/** 获得会话消息的正文：只拼接正文片段，不含思考、工具 */
export const getSessionMessageText = (message: Pick<SessionMessage, 'parts'>): string =>
  (message.parts || [])
    .filter((part) => part.type === AiSessionMessagePartTypeEnum.TEXT)
    .map((part) => part.text)
    .join('')

/** 获得会话消息去重后的网页：按非空链接去重，保留首次出现的；没有链接但有标题或摘要的结果逐条保留 */
export const getSessionWebPages = (pages?: SessionMessageWebPage[]) => {
  const urls = new Set<string>()
  return (pages || []).filter((page) => {
    const url = (page.url || '').trim()
    if (!url) {
      return !!(page.title || page.name || page.summary || page.snippet)
    }
    if (urls.has(url)) {
      return false
    }
    urls.add(url)
    return true
  })
}

/** 获得会话消息的知识引用文案：全部带知识库编号时按知识库计数，否则按引用条数计数；没有引用时为空 */
export const getSessionKnowledgeLabel = (chunks?: SessionMessageChunk[]) => {
  const list = chunks || []
  if (list.length === 0) {
    return ''
  }
  if (list.some((chunk) => chunk.knowledgeId == null)) {
    return `${list.length} 条知识引用`
  }
  return `${new Set(list.map((chunk) => chunk.knowledgeId)).size} 个知识库`
}
