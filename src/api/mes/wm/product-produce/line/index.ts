import request from '@/config/axios'

/** MES 生产入库单行分页 Request VO */
export interface MesWmProductProduceLinePageReqVO extends PageParam {
  feedbackId?: number // 报工单编号
}

/** MES 生产入库单行 Response VO */
export interface MesWmProductProduceLineRespVO {
  id: number // 行ID
  produceId?: number // 入库单ID
  feedbackId?: number // 报工单 ID
  itemId?: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 入库数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  expireDate?: Date // 有效期
  lotNumber?: string // 批号
  qualityStatus?: number // 质检状态
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询生产入库单行分页 */
export const getProductProduceLinePage = async (params: MesWmProductProduceLinePageReqVO) => {
  return request.get<PageResult<MesWmProductProduceLineRespVO[]>>({
    url: '/mes/wm/product-produce-line/page',
    params
  })
}
