/**
 * AI 思考配置：可选档位、请求档位与管理端表单转换校验
 */
import type { AiModelReasoningConfigSaveReqVO, AiModelSaveReqVO } from '@/api/ai/model'

/** 获得模型配置的思考档位：按配置顺序，含 off；未配置时为空数组 */
export function getReasoningLevels(config?: AiModelReasoningConfigSaveReqVO) {
  return (config?.levels || []).map((item) => item.level)
}

/** 计算思考档位：选中的档位在模型配置中时使用，否则用默认档位；未配置档位时返回 undefined，请求不带 reasoningLevel */
export function resolveReasoningLevel(config?: AiModelReasoningConfigSaveReqVO, selected?: string) {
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

// =========== 【管理端表单】相关 ===========

/** 表单中的一行档位：思考参数以 JSON 文本编辑 */
export interface AiReasoningFormRow {
  level: string // 档位值
  options: string // 思考参数 JSON 文本
}

/** 表单中的思考配置 */
export interface AiReasoningFormValue {
  enabled: boolean // 是否配置思考
  rows: AiReasoningFormRow[] // 档位行，从低到高
  defaultLevel?: string // 默认档位
}

/** 解析思考参数 JSON 文本；不是 JSON 对象时返回 undefined */
export function parseReasoningOptions(text?: string): Record<string, unknown> | undefined {
  try {
    const value = JSON.parse(text ?? '')
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return value
    }
  } catch {
    return undefined
  }
  return undefined
}

/** 获得表单中的档位值列表（去掉首尾空格） */
export function getReasoningFormLevels(value?: AiReasoningFormValue) {
  return (value?.rows ?? []).map((row) => row.level.trim())
}

/**
 * 校验表单中的思考配置：只做必填、档位值格式、判重、思考参数 JSON 和默认档位；null、平台和思考参数键由后端保存校验
 *
 * @return 错误提示；校验通过时返回 undefined
 */
export function validateReasoningFormValue(value?: AiReasoningFormValue): string | undefined {
  if (!value?.enabled) {
    return undefined
  }
  const levels = getReasoningFormLevels(value)
  if (levels.length === 0) {
    return '请至少配置一个思考档位'
  }
  const seenLevels = new Set<string>()
  for (const [index, level] of levels.entries()) {
    if (!level) {
      return `第 ${index + 1} 个档位的档位值不能为空`
    }
    if (!/^[a-z0-9_-]{1,32}$/.test(level)) {
      return `档位值「${level}」只能包含小写字母、数字、下划线和中划线，最长 32 位`
    }
    if (seenLevels.has(level)) {
      return `档位值「${level}」重复`
    }
    if (!parseReasoningOptions(value.rows[index]?.options)) {
      return `档位「${level}」的思考参数必须是 JSON 对象`
    }
    seenLevels.add(level)
  }
  if (!value.defaultLevel) {
    return '请选择默认档位'
  }
  if (!levels.includes(value.defaultLevel)) {
    return `默认档位「${value.defaultLevel}」不在档位列表中`
  }
  return undefined
}

/**
 * 构建提交给后端的思考配置
 *
 * 关闭时提交空档位，后端据此清空；开启时整体替换
 */
export function buildReasoningSaveData(
  value?: AiReasoningFormValue
): Required<Pick<AiModelSaveReqVO, 'reasoningConfig'>> {
  if (!value?.enabled) {
    return {
      reasoningConfig: { levels: [] }
    }
  }
  const levels = getReasoningFormLevels(value).map((level, index) => ({
    level,
    options: parseReasoningOptions(value.rows[index]?.options) ?? {}
  }))
  return {
    reasoningConfig: { levels, defaultLevel: value.defaultLevel ?? '' }
  }
}
