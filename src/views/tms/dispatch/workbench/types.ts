import type { TmsDispatchOrderRespVO } from '@/api/tms/dispatch/workbench'

/** 配载篮中的订单 */
export interface DispatchBasketItem {
  order: TmsDispatchOrderRespVO // 订单
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
}
