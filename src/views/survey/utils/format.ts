import { isNumber } from '@/utils'
import { formatSeconds } from '@/utils/date'

/** 格式化作答用时，入参单位为秒，负数按 0 展示；空值与非法值返回空串 */
export function formatAnswerDuration(seconds?: number | null): string {
  if (!isNumber(seconds)) {
    return ''
  }
  const total = Math.max(0, Math.round(seconds))
  const hour = Math.floor(total / 3600)
  const minute = Math.floor((total % 3600) / 60)
  const second = total % 60
  if (hour > 0) {
    return `${hour} 小时 ${minute} 分`
  }
  return minute > 0 ? `${minute} 分 ${second} 秒` : `${second} 秒`
}

/** 格式化倒计时，入参单位为秒；不足 1 小时为 MM:SS，否则为 HH:MM:SS */
export function formatCountdown(seconds: number): string {
  const hour = Math.floor(seconds / 3600)
  const text = formatSeconds(seconds % 3600)
  return hour > 0 ? `${String(hour).padStart(2, '0')}:${text}` : text
}
