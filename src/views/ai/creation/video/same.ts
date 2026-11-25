/**
 * AI 视频：视频市场「做同款」到工作台的交接
 *
 * 市场记下作品编号后进入工作台（地址不带参数），由当前可见的工作台实例取出一次并带入左侧表单；
 * 不经路由参数交接，避免按 fullPath 区分的页面实例、标签页重复创建，导致带入到不可见的旧实例
 */
let pendingSameId: number | undefined

/** 记下待做同款的作品编号 */
export const setPendingSameId = (id: number) => {
  pendingSameId = id
}

/** 取出待做同款的作品编号，取出后清空，只带入一次 */
export const takePendingSameId = (): number | undefined => {
  const id = pendingSameId
  pendingSameId = undefined
  return id
}
