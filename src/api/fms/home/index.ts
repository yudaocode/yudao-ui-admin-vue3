import request from '@/config/axios'

/** FMS 首页财务指标 Response VO */
export interface FmsHomeMetricRespVO {
  key: string // 指标标识
  name: string // 指标名称
  amount: number // 指标金额
}

/** FMS 首页财务指标趋势 Response VO */
export interface FmsHomeTrendRespVO {
  month: string // 会计期间
  metrics: FmsHomeMetricRespVO[] // 动态财务指标数组
  income: number // 收入
  operatingCost: number // 成本
  profit: number // 利润
  expense: number // 费用
  other: number // 其他
}

/** FMS 首页 Response VO */
export interface FmsHomeRespVO {
  currentMonth: string // 当前会计期间
  metrics: FmsHomeMetricRespVO[] // 当期财务指标数组
  trends: FmsHomeTrendRespVO[] // 财务指标趋势数组
}

/** FMS 首页财务指标趋势 Response VO */
export interface FmsHomeMetricDetailTrendRespVO {
  month: string // 会计期间
  amount: number // 指标金额
}

/** FMS 首页财务指标科目构成 Response VO */
export interface FmsHomeMetricDetailStructureRespVO {
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  subjectName: string // 科目名称
  amount: number // 科目金额
}

/** FMS 首页财务指标明细 Response VO */
export interface FmsHomeMetricDetailRespVO {
  key: string // 指标标识
  name: string // 指标名称
  trends: FmsHomeMetricDetailTrendRespVO[] // 财务指标趋势数组
  structure: FmsHomeMetricDetailStructureRespVO[] // 当期科目构成数组
}

/** 查询首页数据 */
export const getHome = async (accountSetId: number) => {
  return await request.get<FmsHomeRespVO>({ url: '/fms/home/get', params: { accountSetId } })
}

/** 查询首页财务指标明细 */
export const getHomeMetricDetail = async (accountSetId: number, metricKey: string) => {
  return await request.get<FmsHomeMetricDetailRespVO>({
    url: '/fms/home/metric-detail',
    params: { accountSetId, metricKey }
  })
}
