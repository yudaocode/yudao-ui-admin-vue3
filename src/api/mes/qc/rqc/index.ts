import request from '@/config/axios'

/** MES 退货检验单分页 Request VO */
export interface MesQcRqcPageReqVO extends PageParam {
  code?: string // 检验单编号
  sourceDocType?: number // 来源单据类型
  sourceDocCode?: string // 来源单据编码
  itemId?: number // 产品物料 ID
  batchCode?: string // 批次号
  checkResult?: number // 检测结果
  status?: number // 状态
  inspectorUserId?: number // 检测人员用户 ID
}

/** MES 退货检验单新增/修改 Request VO */
export interface MesQcRqcSaveReqVO {
  id?: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  templateId?: number // 检验模板 ID
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  type: number // 检验类型
  itemId: number // 产品物料 ID
  batchCode?: string // 批次号
  checkQuantity: number // 检测数量
  qualifiedQuantity: number // 合格品数量
  unqualifiedQuantity: number // 不合格数量
  checkResult?: number // 检测结果
  inspectDate: Date // 检测日期
  inspectorUserId: number // 检测人员用户 ID
  remark?: string // 备注
}

/** MES 退货检验单 Response VO */
export interface MesQcRqcRespVO {
  id: number // 编号
  code: string // 检验单编号
  name: string // 检验单名称
  templateId: number // 检验模板 ID
  sourceDocType?: number // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceLineId?: number // 来源单据行 ID
  sourceDocCode?: string // 来源单据编码
  type?: number // 检验类型
  itemId: number // 产品物料 ID
  itemCode?: string // 产品物料编码
  itemName?: string // 产品物料名称
  itemSpecification?: string // 规格型号
  unitName?: string // 单位名称
  batchCode?: string // 批次号
  checkQuantity?: number // 检测数量
  qualifiedQuantity?: number // 合格品数量
  unqualifiedQuantity?: number // 不合格数量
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

/** 查询退货检验单分页 */
export const getRqcPage = async (params: MesQcRqcPageReqVO) => {
  return await request.get<PageResult<MesQcRqcRespVO>>({ url: `/mes/qc/rqc/page`, params })
}

/** 查询退货检验单 */
export const getRqc = async (id: number) => {
  return await request.get<MesQcRqcRespVO | null>({ url: `/mes/qc/rqc/get?id=` + id })
}

/** 新增退货检验单 */
export const createRqc = async (data: MesQcRqcSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/rqc/create`, data })
}

/** 更新退货检验单 */
export const updateRqc = async (data: MesQcRqcSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/rqc/update`, data })
}

/** 完成退货检验单 */
export const finishRqc = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/qc/rqc/finish?id=` + id })
}

/** 删除退货检验单 */
export const deleteRqc = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/rqc/delete?id=` + id })
}

/** 导出退货检验单 Excel */
export const exportRqc = async (params: MesQcRqcPageReqVO) => {
  return await request.download({ url: `/mes/qc/rqc/export-excel`, params })
}
