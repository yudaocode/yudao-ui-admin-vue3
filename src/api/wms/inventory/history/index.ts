import request from '@/config/axios'

/** WMS 库存流水分页 Request VO */
export interface WmsInventoryHistoryPageReqVO extends PageParam {
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  skuId?: number // 商品 SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  warehouseId?: number // 仓库编号
  orderNo?: string // 单据号
  orderType?: number // 单据类型，参见 WmsOrderTypeEnum 枚举
  createTime?: string[] // 操作时间
}

/** WMS 库存流水 Response VO */
export interface WmsInventoryHistoryRespVO {
  id: number // 编号
  itemId: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  unit?: string // 商品单位
  skuId: number // 商品 SKU 编号
  skuCode?: string // 规格编号
  skuName?: string // 规格名称
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  quantity: number // 库存变化数量
  beforeQuantity?: number // 变化前库存数量
  afterQuantity?: number // 变化后库存数量
  price?: number // 单价
  totalPrice?: number // 库存变化金额
  remark?: string // 备注
  orderId?: number // 单据编号
  orderNo?: string // 单据号
  orderType?: number // 单据类型，参见 WmsOrderTypeEnum 枚举
  createTime: Date // 创建时间
}

/** 查询库存流水分页 */
export const getInventoryHistoryPage = async (params: WmsInventoryHistoryPageReqVO) => {
  return await request.get<PageResult<WmsInventoryHistoryRespVO>>({
    url: '/wms/inventory-history/page',
    params
  })
}
