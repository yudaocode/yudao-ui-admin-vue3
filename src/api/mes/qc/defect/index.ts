import request from '@/config/axios'

/** MES 缺陷类型分页 Request VO */
export interface MesQcDefectPageReqVO extends PageParam {
  code?: string // 缺陷编码
  name?: string // 缺陷描述
  type?: number // 检测项类型
  level?: number // 缺陷等级
}

/** MES 缺陷类型新增/修改 Request VO */
export interface MesQcDefectSaveReqVO {
  id?: number // 编号
  code: string // 缺陷编码
  name: string // 缺陷描述
  type: number // 检测项类型
  level: number // 缺陷等级，参见 MesQcDefectLevelEnum 枚举
  remark?: string // 备注
}

/** MES 缺陷类型 Response VO */
export interface MesQcDefectRespVO {
  id: number // 编号
  code: string // 缺陷编码
  name: string // 缺陷描述
  type: number // 检测项类型
  level: number // 缺陷等级
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询缺陷类型分页 */
export const getDefectPage = async (params: MesQcDefectPageReqVO) => {
  return await request.get<PageResult<MesQcDefectRespVO[]>>({ url: `/mes/qc/defect/page`, params })
}

/** 查询缺陷类型精简列表 */
export const getDefectSimpleList = async () => {
  return await request.get<MesQcDefectRespVO[]>({ url: `/mes/qc/defect/simple-list` })
}

/** 查询缺陷类型详情 */
export const getDefect = async (id: number) => {
  return await request.get<MesQcDefectRespVO>({ url: `/mes/qc/defect/get?id=` + id })
}

/** 新增缺陷类型 */
export const createDefect = async (data: MesQcDefectSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/defect/create`, data })
}

/** 修改缺陷类型 */
export const updateDefect = async (data: MesQcDefectSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/defect/update`, data })
}

/** 删除缺陷类型 */
export const deleteDefect = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/defect/delete?id=` + id })
}

/** 导出缺陷类型 Excel */
export const exportDefect = async (params: MesQcDefectPageReqVO) => {
  return await request.download({ url: `/mes/qc/defect/export-excel`, params })
}
