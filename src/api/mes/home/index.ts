import request from '@/config/axios'

/** MES 首页生产趋势 Response VO */
export interface MesHomeProductionTrendRespVO {
  date: string // 日期
  quantity: number // 产量
  qualifiedQuantity: number // 合格品数量
  unqualifiedQuantity: number // 不良品数量
}

/** MES 首页汇总统计 Response VO */
export interface MesHomeSummaryRespVO {
  workOrderActiveCount: number // 进行中工单数
  workOrderPrepareCount: number // 待排产工单数（草稿）
  workOrderFinishedCount: number // 已完成工单数
  todayOutput: number // 今日报工总产量
  yesterdayOutput: number // 昨日报工总产量
  todayQualifiedQuantity: number // 今日合格品数量
  todayUnqualifiedQuantity: number // 今日不良品数量
  machineryTotal: number // 设备总数
  machineryProducing: number // 运行中设备数
  machineryStop: number // 停机设备数
  machineryMaintenance: number // 维护中设备数
  andonActiveCount: number // 未处置安灯报警数
  repairActiveCount: number // 未完成维修工单数
}

/** MES 首页工单状态分布 Response VO */
export interface MesHomeWorkOrderStatusRespVO {
  status: number // 状态值
  statusName: string // 状态名
  count: number // 工单数量
}

/** 查询首页汇总统计 */
export const getHomeSummary = async () => {
  return await request.get<MesHomeSummaryRespVO>({ url: `/mes/home-statistics/summary` })
}

/** 查询工单状态分布 */
export const getWorkOrderStatusDistribution = async () => {
  return await request.get<MesHomeWorkOrderStatusRespVO[]>({
    url: `/mes/home-statistics/work-order-status`
  })
}

/** 查询生产趋势 */
export const getProductionTrend = async (days?: number) => {
  return await request.get<MesHomeProductionTrendRespVO[]>({
    url: `/mes/home-statistics/production-trend`,
    params: { days }
  })
}
