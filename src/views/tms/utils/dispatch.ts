// TODO DONE @AI：为什么这里抽 utils 噢？按道理说，应该在 tms/utils 里？；已迁入 views/tms/utils/dispatch.ts 并删除二级目录 dispatch/utils/，AGENTS.md 方案 B 第 9 条已约束
// TODO DONE @AI：为什么抽 types？每个模块自己可以抽么？需要讨论下？！；已统一收口至 views/tms/utils/dispatch.ts，并删除 dispatch/workbench/types.ts 与 dispatch/components/types.ts，AGENTS.md 方案 B 第 9 条已约束：跨文件复用的类型放 views/<模块>/utils/，不零散新建 types.ts
import type { TmsDispatchOrderRespVO, TmsTripStopCreateReqVO } from '@/api/tms/dispatch/workbench'

import { TmsMeasureTypeEnum, TmsTripStopTypeEnum } from '@/utils/constants'

/** 配载篮中的订单 */
export interface DispatchBasketItem {
  order: TmsDispatchOrderRespVO // 订单
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
}

/** 派车的运力信息 */
export interface TripCapacity {
  outsourced?: boolean // 是否外协
  carrierId?: number // 承运商编号
  vehicleId?: number // 主车编号
  trailerId?: number // 挂车编号
  driverId?: number // 司机编号
}

/** 订单的计划量，用于换算辅助计量 */
interface PlannedMeasure {
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  plannedCount: number // 计划件数
  plannedVolume: number // 计划体积
  plannedWeight: number // 计划重量
}

/** 按本车主计量占计划的比例，换算实装重量、体积和件数 */
export function buildLoaded(order: PlannedMeasure, measure: number) {
  let planned = order.plannedCount
  if (order.measureType === TmsMeasureTypeEnum.WEIGHT) {
    planned = order.plannedWeight
  } else if (order.measureType === TmsMeasureTypeEnum.VOLUME) {
    planned = order.plannedVolume
  }
  const ratio = planned ? measure / planned : 0
  return {
    loadedWeight: Number((order.plannedWeight * ratio).toFixed(3)),
    loadedVolume: Number((order.plannedVolume * ratio).toFixed(3)),
    loadedCount: Math.round(order.plannedCount * ratio)
  }
}

/** 校验每个订单的装货站都早于卸货站 */
export function isStopOrderValid(stops: TmsTripStopCreateReqVO[]) {
  const loadedOrderIds = new Set<number>()
  for (const stop of stops) {
    for (const orderId of stop.orderIds) {
      if (stop.type === TmsTripStopTypeEnum.LOAD) {
        loadedOrderIds.add(orderId)
      } else if (!loadedOrderIds.has(orderId)) {
        return false
      }
    }
  }
  return true
}
