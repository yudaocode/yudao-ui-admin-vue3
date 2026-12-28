import request from '@/config/axios'

/** MES 检验结果分页 Request VO */
export interface MesQcIndicatorResultPageReqVO extends PageParam {
  qcId?: number // 关联质检单ID
  qcType?: number // 质检类型，参见 MesQcTypeEnum 枚举
  code?: string // 样品编号
  itemId?: number // 产品物料ID
}

/** 检验结果明细项 */
export interface MesQcIndicatorResultItemSaveReqVO {
  id?: number // 编号（更新时传入已有明细的 ID）
  indicatorId?: number // 检测指标ID
  value?: string // 检测值（统一存为字符串）
  remark?: string // 备注
}

/** MES 检验结果创建/更新 Request VO */
export interface MesQcIndicatorResultSaveReqVO {
  id?: number // 编号
  code?: string // 样品编号
  qcId: number // 关联质检单ID
  qcType: number // 质检类型，参见 MesQcTypeEnum 枚举
  sn?: string // 物资SN
  remark?: string // 备注
  items: MesQcIndicatorResultItemSaveReqVO[] // 检验结果明细列表
}

/** 检验结果明细项 */
export interface MesQcIndicatorResultItemRespVO {
  id: number // 编号
  resultId?: number // 关联检验结果ID
  indicatorId?: number // 检测指标ID
  value?: string // 检测值（统一存为字符串）
  remark?: string // 备注
  indicatorName?: string // 检测指标名称
  valueType?: number // 质检值类型
  valueSpecification?: string // 值属性
}

/** MES 检验结果 Response VO */
export interface MesQcIndicatorResultRespVO {
  id: number // 编号
  code?: string // 样品编号
  qcId: number // 关联质检单ID
  qcType: number // 质检类型
  itemId?: number // 产品物料ID
  sn?: string // 物资SN
  remark?: string // 备注
  createTime: Date // 创建时间
  items?: MesQcIndicatorResultItemRespVO[] // 检验结果明细列表
}

/** MES 检验结果明细 VO */
export interface QcIndicatorResultDetailVO {
  id: number // 编号
  resultId: number // 关联检验结果ID
  indicatorId: number // 检测指标ID
  value: string // 检测值（统一存为字符串）
  remark: string // 备注
  // 关联查询字段（来自 indicator）
  indicatorName: string // 检测指标名称
  valueType: number // 质检值类型
  valueSpecification: string // 值属性
}

/** 查询检验结果分页 */
export const getIndicatorResultPage = async (params: MesQcIndicatorResultPageReqVO) => {
  return await request.get<PageResult<MesQcIndicatorResultRespVO>>({
    url: `/mes/qc/indicator-result/page`,
    params
  })
}

/** 查询检验结果详情（含检测项模板） */
export const getIndicatorResultDetail = async (qcId: number, qcType: number, id?: number) => {
  return await request.get<MesQcIndicatorResultRespVO>({
    url: `/mes/qc/indicator-result/get-detail`,
    params: { id, qcId, qcType }
  })
}

/** 新增检验结果 */
export const createIndicatorResult = async (data: MesQcIndicatorResultSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/indicator-result/create`, data })
}

/** 更新检验结果 */
export const updateIndicatorResult = async (data: MesQcIndicatorResultSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/indicator-result/update`, data })
}

/** 删除检验结果 */
export const deleteIndicatorResult = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/indicator-result/delete?id=` + id })
}
