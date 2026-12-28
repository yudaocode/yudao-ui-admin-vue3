import request from '@/config/axios'

/** MES 来料检验单分页 Request VO */
export interface MesQcIqcPageReqVO extends PageParam {
  code?: string // 检验单编号
  vendorId?: number // 供应商 ID
  vendorBatch?: string // 供应商批次号
  itemId?: number // 产品物料 ID
  checkResult?: number // 检测结果
  inspectorUserId?: number // 检测人员用户 ID
  receiveDate?: string[] // 来料日期
  inspectDate?: string[] // 检测日期
}

/** MES 来料检验单新增/修改 Request VO */
export interface MesQcIqcSaveReqVO {
  id?: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  vendorId: number // 供应商 ID
  vendorBatch?: string // 供应商批次号
  itemId: number // 产品物料 ID
  receivedQuantity: number // 本次接收数量
  qualifiedQuantity: number // 合格品数量
  unqualifiedQuantity: number // 不合格品数量
  inspectorUserId: number // 检测人员用户 ID
  inspectDate: Date // 检测日期
  checkResult?: number // 检测结果
  receiveDate: Date // 来料日期
  remark?: string // 备注
}

/** MES 来料检验单 Response VO */
export interface MesQcIqcRespVO {
  id: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  templateId: number // 检验模板 ID
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  sourceDocCode?: string // 来源单据编号
  vendorId: number // 供应商 ID
  vendorNickname?: string // 供应商简称
  vendorBatch?: string // 供应商批次号
  itemId: number // 产品物料 ID
  itemCode?: string // 产品物料编码
  itemName?: string // 产品物料名称
  itemSpecification?: string // 规格型号
  unitName?: string // 单位名称
  receivedQuantity: number // 本次接收数量
  checkQuantity?: number // 本次检测数量
  qualifiedQuantity?: number // 合格品数量
  unqualifiedQuantity?: number // 不合格品数量
  criticalRate?: number // 致命缺陷率（%）
  majorRate?: number // 严重缺陷率（%）
  minorRate?: number // 轻微缺陷率（%）
  criticalQuantity?: number // 致命缺陷数量
  majorQuantity?: number // 严重缺陷数量
  minorQuantity?: number // 轻微缺陷数量
  checkResult?: number // 检测结果
  receiveDate?: Date // 来料日期
  inspectDate?: Date // 检测日期
  inspectorUserId?: number // 检测人员用户 ID
  inspectorNickname?: string // 检测人员昵称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询来料检验单分页 */
export const getIqcPage = async (params: MesQcIqcPageReqVO) => {
  return await request.get<PageResult<MesQcIqcRespVO>>({ url: `/mes/qc/iqc/page`, params })
}

/** 查询来料检验单 */
export const getIqc = async (id: number) => {
  return await request.get<MesQcIqcRespVO | null>({ url: `/mes/qc/iqc/get?id=` + id })
}

/** 新增来料检验单 */
export const createIqc = async (data: MesQcIqcSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/iqc/create`, data })
}

/** 更新来料检验单 */
export const updateIqc = async (data: MesQcIqcSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/iqc/update`, data })
}

/** 完成来料检验单 */
export const finishIqc = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/qc/iqc/finish?id=` + id })
}

/** 删除来料检验单 */
export const deleteIqc = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/iqc/delete?id=` + id })
}

/** 导出来料检验单 Excel */
export const exportIqc = async (params: MesQcIqcPageReqVO) => {
  return await request.download({ url: `/mes/qc/iqc/export-excel`, params })
}
