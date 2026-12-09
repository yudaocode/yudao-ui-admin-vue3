import request from '@/config/axios'

/** WMS 盘库单明细 Response VO */
export interface WmsCheckOrderDetailRespVO {
  id: number // 编号
  orderId: number // 盘库单编号
  itemId?: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  unit?: string // 商品单位
  skuId: number // SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  inventoryId?: number // 库存编号
  receiptTime?: Date // 入库时间
  quantity: number // 账面数量
  checkQuantity: number // 实盘数量
  price?: number // 单价
  createTime: Date // 创建时间
}

/** 查询盘库单明细列表 */
export const getCheckOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsCheckOrderDetailRespVO[]>({
    url: '/wms/check-order-detail/list-by-order-id?orderId=' + orderId
  })
}
