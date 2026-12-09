import request from '@/config/axios'

/** WMS 入库单明细 Response VO */
export interface WmsReceiptOrderDetailRespVO {
  id: number // 编号
  orderId: number // 入库单编号
  itemId?: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  unit?: string // 商品单位
  skuId: number // SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  quantity: number // 入库数量
  price?: number // 单价
  totalPrice?: number // 行金额
  createTime: Date // 创建时间
}

/** 查询入库单明细列表 */
export const getReceiptOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsReceiptOrderDetailRespVO[]>({
    url: '/wms/receipt-order-detail/list-by-order-id?orderId=' + orderId
  })
}
