import type { SurveyOcrStatusRespVO } from '@/api/survey/survey'

import { getSurveyOcrStatus } from '@/api/survey/survey'

const ocrStatus = shallowRef<SurveyOcrStatusRespVO>() // 后端的 OCR 配置状态，设计器内共用
let loadingTask: Promise<void> | undefined

/** 后端的 OCR 配置状态，用于提示填写页能否识别 */
export function useOcrStatus() {
  /** 请求状态 */
  async function requestOcrStatus() {
    try {
      ocrStatus.value = await getSurveyOcrStatus()
    } catch {
      // 状态只用于提示，加载失败时仍可修改配置，下次需要时重试
    } finally {
      loadingTask = undefined
    }
  }

  /** 加载状态；已加载时跳过，切换题目时不重复请求 */
  async function loadOcrStatus() {
    if (!ocrStatus.value) {
      loadingTask ??= requestOcrStatus()
      await loadingTask
    }
  }

  return {
    ocrStatus,
    loadOcrStatus
  }
}
