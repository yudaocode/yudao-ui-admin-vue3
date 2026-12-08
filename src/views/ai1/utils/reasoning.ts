/**
 * AI 思考配置：可选档位与请求档位用的工具方法
 */
import type { AiModelReasoningConfigSaveReqVO } from '@/api/ai1/model'

/** 获得模型配置的思考档位：按配置顺序，含 off；未配置时为空数组 */
export const getReasoningLevels = (config?: AiModelReasoningConfigSaveReqVO) => {
  return (config?.levels || []).map((item) => item.level)
}

/** 计算思考档位：选中的档位在模型配置中时使用，否则用默认档位；未配置档位时返回 undefined，请求不带 reasoningLevel */
export const resolveReasoningLevel = (
  config?: AiModelReasoningConfigSaveReqVO,
  selected?: string
) => {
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
