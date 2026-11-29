// TODO @AI：挪到 utils 噢；
import dayjs from 'dayjs'

/** 图表与头像的配色 */
// TODO @AI：应该拿到全局？
export const CHART_COLORS = ['#409eff', '#2fb38a', '#f0a23a', '#8b7cf6', '#c0c4cc']

/** 名称首字，用于没有头像时的占位 */
// TODO @AI：应该拿到全局？
export const getFirstChar = (name?: string) => (name || 'A').trim().charAt(0).toUpperCase()

/** 没有头像时的占位配色：按编号取色 */
// TODO @AI：应该拿到全局？
export const getAvatarStyle = (id?: number, avatar?: string) => {
  if (avatar) {
    return undefined
  }
  const color = CHART_COLORS[(id || 0) % (CHART_COLORS.length - 1)]
  return { backgroundColor: `${color}24`, color }
}

/** 格式化最近时间：刚刚、x 分钟前、今天、昨天、月-日 */
// TODO @AI：看看全局有没。这个应该在全局的噢，或者全局有替代的；
export const formatRecentTime = (time?: Date) => {
  if (!time) {
    return ''
  }
  const date = dayjs(time)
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

/** 格式化 Token：未知时显示 -，较大时缩写 */
// TODO @AI：应该有合适的方法替代下；
export const formatTokens = (value?: number) => {
  if (value === undefined || value === null) {
    return '-'
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }
  return value.toLocaleString()
}

/** 较上一周期的变化：没有变化时为持平；上一周期为 0 时无法计算比例，展示差值 */
// TODO @AI：看看全局有没。这个应该在全局的噢，或者全局有替代的；
export const formatDelta = (current: number, previous: number, percent: boolean) => {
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

/** Agent 名称：当前不可用的 Agent 不展示原名称 */
// TODO @AI：应该有可替代的；agent#编号？如果看不到？
export const getAgentName = (name?: string) => name || '已不可用的 Agent'