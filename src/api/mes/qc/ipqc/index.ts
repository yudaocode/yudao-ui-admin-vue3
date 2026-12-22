import request from '@/config/axios'

/** MES 过程检验单分页 Request VO */
export interface MesQcIpqcPageReqVO extends PageParam {
  code?: string // 检验单编号
  type?: number // IPQC 检验类型
  workOrderId?: number // 生产工单 ID
  itemId?: number // 产品物料 ID
  checkResult?: number // 检测结果
  status?: number // 状态
  inspectorUserId?: number // 检测人员用户 ID
}

/** MES 过程检验单新增/修改 Request VO */
export interface MesQcIpqcSaveReqVO {
  id?: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  type: number // IPQC 检验类型
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  workOrderId: number // 生产工单 ID
  taskId?: number // 生产任务 ID
  workstationId: number // 工位 ID
  processId?: number // 工序 ID
  itemId?: number // 产品物料 ID
  checkQuantity: number // 检测数量
  qualifiedQuantity: number // 合格品数量
  unqualifiedQuantity: number // 不合格品数量
  laborScrapQuantity: number // 工废数量
  materialScrapQuantity: number // 料废数量
  otherScrapQuantity: number // 其他废品数量
  checkResult?: number // 检测结果
  inspectDate?: Date // 检测日期
  inspectorUserId?: number // 检测人员用户 ID
  remark?: string // 备注
}

/** MES 过程检验单 Response VO */
export interface MesQcIpqcRespVO {
  id: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  type: number // IPQC 检验类型
  templateId: number // 检验模板 ID
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  sourceDocCode?: string // 来源单据编号
  workOrderId: number // 生产工单 ID
  workOrderCode?: string // 工单编号
  workOrderName?: string // 工单名称
  taskId?: number // 生产任务 ID
  workstationId: number // 工位 ID
  workstationName?: string // 工位名称
  processId?: number // 工序 ID
  processName?: string // 工序名称
  itemId: number // 产品物料 ID
  itemCode?: string // 产品物料编码
  itemName?: string // 产品物料名称
  itemSpecification?: string // 规格型号
  unitName?: string // 单位名称
  checkQuantity?: number // 检测数量
  qualifiedQuantity?: number // 合格品数量
  unqualifiedQuantity?: number // 不合格品数量
  laborScrapQuantity?: number // 工废数量
  materialScrapQuantity?: number // 料废数量
  otherScrapQuantity?: number // 其他废品数量
  criticalRate?: number // 致命缺陷率（%）
  majorRate?: number // 严重缺陷率（%）
  minorRate?: number // 轻微缺陷率（%）
  criticalQuantity?: number // 致命缺陷数量
  majorQuantity?: number // 严重缺陷数量
  minorQuantity?: number // 轻微缺陷数量
  checkResult?: number // 检测结果
  inspectDate?: Date // 检测日期
  inspectorUserId?: number // 检测人员用户 ID
  inspectorNickname?: string // 检测人员昵称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询过程检验单分页 */
export const getIpqcPage = async (params: MesQcIpqcPageReqVO) => {
  return await request.get<PageResult<MesQcIpqcRespVO>>({ url: `/mes/qc/ipqc/page`, params })
}

/** 查询过程检验单 */
export const getIpqc = async (id: number) => {
  return await request.get<MesQcIpqcRespVO | null>({ url: `/mes/qc/ipqc/get?id=` + id })
}

/** 新增过程检验单 */
export const createIpqc = async (data: MesQcIpqcSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/ipqc/create`, data })
}

/** 更新过程检验单 */
export const updateIpqc = async (data: MesQcIpqcSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/ipqc/update`, data })
}

/** 完成过程检验单 */
export const finishIpqc = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/qc/ipqc/finish?id=` + id })
}

/** 删除过程检验单 */
export const deleteIpqc = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/ipqc/delete?id=` + id })
}

/** 导出过程检验单 Excel */
export const exportIpqc = async (params: MesQcIpqcPageReqVO) => {
  return await request.download({ url: `/mes/qc/ipqc/export-excel`, params })
}
