import request from '@/config/axios'

/** WMS 出库单明细 Response VO */
export interface WmsShipmentOrderDetailRespVO {
  id: number // 编号
  orderId: number // 出库单编号
  itemId?: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  unit?: string // 商品单位
  skuId: number // SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  quantity: number // 出库数量
  price?: number // 单价
  totalPrice?: number // 行金额
  createTime: Date // 创建时间
}

/** 查询出库单明细列表 */
export const getShipmentOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsShipmentOrderDetailRespVO[]>({
    url: '/wms/shipment-order-detail/list-by-order-id?orderId=' + orderId
  })
}
