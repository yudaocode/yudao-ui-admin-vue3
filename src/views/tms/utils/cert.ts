/** 证照剩余天数的说明，过期天数为负数 */
export function formatRemainDays(days?: number | null): string {
  if (days === undefined || days === null) {
    return ''
  }
  return days < 0 ? `已过期 ${-days} 天` : `剩余 ${days} 天`
}
