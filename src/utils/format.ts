import { CommonStatusEnum } from '@/utils/constants'

/** 构建带启停状态的选项：停用项置底并禁用，组内保持原顺序 */
export function buildStatusOptions<T extends { disabled?: boolean; status?: number }>(
  list: T[]
): (T & { disabled: boolean })[] {
  const options = list.map((item) => ({
    ...item,
    disabled: Boolean(item.disabled) || item.status === CommonStatusEnum.DISABLE
  }))
  return [
    ...options.filter((item) => item.status !== CommonStatusEnum.DISABLE),
    ...options.filter((item) => item.status === CommonStatusEnum.DISABLE)
  ]
}
