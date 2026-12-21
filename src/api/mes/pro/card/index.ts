import request from '@/config/axios'

/** MES 生产流转卡分页 Request VO */
export interface MesProCardPageReqVO extends PageParam {
  code?: string // 流转卡编码
  workOrderId?: number // 生产工单编号
  itemId?: number // 产品物料编号
  batchCode?: string // 批次号
}

/** MES 生产流转卡新增/修改 Request VO */
export interface MesProCardSaveReqVO {
  id?: number // 编号
  code: string // 流转卡编码
  workOrderId: number // 生产工单编号
  itemId: number // 产品物料编号
  batchCode?: string // 批次号
  transferedQuantity: number // 流转数量
  remark?: string // 备注
}

/** MES 生产流转卡 Response VO */
export interface MesProCardRespVO {
  id: number // 编号
  code?: string // 流转卡编码
  workOrderId?: number // 生产工单编号
  workOrderCode?: string // 工单编码
  workOrderName?: string // 工单名称
  itemId?: number // 产品物料编号
  batchCode?: string // 批次号
  itemCode?: string // 产品编码
  itemName?: string // 产品名称
  specification?: string // 规格型号
  unitMeasureId?: number // 单位编号
  unitMeasureName?: string // 单位名称
  transferedQuantity?: number // 流转数量
  status?: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产流转卡分页 */
export const getCardPage = async (params: MesProCardPageReqVO) => {
  return await request.get<PageResult<MesProCardRespVO>>({ url: `/mes/pro/card/page`, params })
}

/** 查询生产流转卡 */
export const getCard = async (id: number) => {
  return await request.get<MesProCardRespVO | null>({ url: `/mes/pro/card/get?id=` + id })
}

/** 新增生产流转卡 */
export const createCard = async (data: MesProCardSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/card/create`, data })
}

/** 更新生产流转卡 */
export const updateCard = async (data: MesProCardSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/card/update`, data })
}

/** 删除生产流转卡 */
export const deleteCard = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/card/delete?id=` + id })
}

/** 导出生产流转卡 Excel */
export const exportCard = async (params: MesProCardPageReqVO) => {
  return await request.download({ url: `/mes/pro/card/export-excel`, params })
}

/** 提交生产流转卡 */
export const submitCard = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/pro/card/submit?id=` + id })
}

/** 完成生产流转卡 */
export const finishCard = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/pro/card/finish?id=` + id })
}

/** 取消生产流转卡 */
export const cancelCard = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/pro/card/cancel?id=` + id })
}
