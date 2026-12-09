import request from '@/config/axios'

/** WMS 移库单明细 Response VO */
export interface WmsMovementOrderDetailRespVO {
  id: number // 编号
  orderId: number // 移库单编号
  itemId?: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  unit?: string // 商品单位
  skuId: number // SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  sourceWarehouseId: number // 来源仓库编号
  sourceWarehouseName?: string // 来源仓库名称
  targetWarehouseId: number // 目标仓库编号
  targetWarehouseName?: string // 目标仓库名称
  quantity: number // 移库数量
  price?: number // 单价
  totalPrice?: number // 行金额
  createTime: Date // 创建时间
}

/** 查询移库单明细列表 */
export const getMovementOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsMovementOrderDetailRespVO[]>({
    url: '/wms/movement-order-detail/list-by-order-id?orderId=' + orderId
  })
}
