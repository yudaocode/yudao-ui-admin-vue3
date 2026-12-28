import request from '@/config/axios'

/** MES 销售退货单行分页 Request VO */
export interface MesWmReturnSalesLinePageReqVO extends PageParam {
  returnId?: number // 退货单ID
  itemId?: number // 物料ID
}

/** MES 销售退货单行新增/修改 Request VO */
export interface MesWmReturnSalesLineSaveReqVO {
  id?: number // 行ID
  returnId: number // 退货单ID
  itemId: number // 物料ID
  quantity: number // 退货数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  rqcCheckFlag?: boolean // 是否需要质检
  remark?: string // 备注
}

/** MES 销售退货单行 Response VO */
export interface MesWmReturnSalesLineRespVO {
  id: number // 行ID
  returnId: number // 退货单ID
  itemId: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  itemSpecification?: string // 物料规格
  itemUnit?: string // 计量单位
  quantity: number // 退货数量
  batchId?: number // 批次ID
  rqcId?: number // 退货检验单 ID
  rqcCheckFlag?: boolean // 是否需要质检
  batchCode?: string // 批次号
  qualityStatus?: number // 质量状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询销售退货单行分页 */
export const getReturnSalesLinePage = async (params: MesWmReturnSalesLinePageReqVO) => {
  return await request.get<PageResult<MesWmReturnSalesLineRespVO>>({
    url: '/mes/wm/return-sales-line/page',
    params
  })
}

/** 查询销售退货单行 */
export const getReturnSalesLine = async (id: number) => {
  return await request.get<MesWmReturnSalesLineRespVO | null>({
    url: '/mes/wm/return-sales-line/get?id=' + id
  })
}

/** 新增销售退货单行 */
export const createReturnSalesLine = async (data: MesWmReturnSalesLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-sales-line/create', data })
}

/** 更新销售退货单行 */
export const updateReturnSalesLine = async (data: MesWmReturnSalesLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales-line/update', data })
}

/** 删除销售退货单行 */
export const deleteReturnSalesLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-sales-line/delete?id=' + id })
}
