/** 图表与头像的配色 */
// TODO @AI：应该拿到全局？
export const CHART_COLORS = ['#409eff', '#2fb38a', '#f0a23a', '#8b7cf6', '#c0c4cc']

/** 没有头像时的占位配色：按编号取色 */
// TODO @AI：应该拿到全局？
export const getAvatarStyle = (id?: number, avatar?: string) => {
  if (avatar) {
    return undefined
  }
  const color = CHART_COLORS[(id || 0) % (CHART_COLORS.length - 1)]
  return { backgroundColor: `${color}24`, color }
}
