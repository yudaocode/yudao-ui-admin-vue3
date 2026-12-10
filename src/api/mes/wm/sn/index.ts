import request from '@/config/axios'

/** MES SN 码分页 Request VO */
export interface MesWmSnPageReqVO extends PageParam {
  uuid?: string // 批次 UUID
  code?: string // SN 码
  itemId?: number // 物料编号
  batchCode?: string // 批次号
  createTime?: string[] // 创建时间
}

/** MES SN 码生成 Request VO */
export interface MesWmSnGenerateReqVO {
  itemId: number // 物料编号
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  count: number // 生成数量
}

/** MES SN 码分组 Response VO */
export interface MesWmSnGroupRespVO {
  uuid?: string // 批次 UUID
  count?: number // SN 码数量
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitName?: string // 单位
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  createTime?: Date // 创建时间
}

/** MES SN 码 Response VO */
export interface MesWmSnRespVO {
  id: number // 编号
  uuid?: string // 批次 UUID
  code?: string // SN 码
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitName?: string // 单位
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  createTime?: Date // 创建时间
}

/** 生成 SN 码 */
export const generateSnCodes = async (data: MesWmSnGenerateReqVO) => {
  return await request.post<boolean>({ url: `/mes/wm/sn/generate`, data })
}

/** 查询 SN 码分组分页 */
export const getSnGroupPage = async (params: MesWmSnPageReqVO) => {
  return await request.get<PageResult<MesWmSnGroupRespVO[]>>({
    url: `/mes/wm/sn/group-page`,
    params
  })
}

/** 查询批次 SN 码明细列表 */
export const getSnListByUuid = async (uuid: string) => {
  return await request.get<MesWmSnRespVO[]>({ url: `/mes/wm/sn/list-by-uuid`, params: { uuid } })
}

/** 批量删除 SN 码（按批次 UUID） */
export const deleteSnBatch = async (uuid: string) => {
  return await request.delete<boolean>({ url: `/mes/wm/sn/delete-batch`, params: { uuid } })
}

/** 导出 SN 码分组 Excel */
export const exportSnGroupExcel = async (params: MesWmSnPageReqVO) => {
  return await request.download({ url: `/mes/wm/sn/group-export-excel`, params })
}

/** 导出批次 SN 码明细 Excel */
export const exportSnDetailExcel = async (uuid: string) => {
  return await request.download({ url: `/mes/wm/sn/export-excel`, params: { uuid } })
}
