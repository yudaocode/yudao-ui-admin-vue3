import request from '@/config/axios'

/** MES 质检方案分页 Request VO */
export interface MesQcTemplatePageReqVO extends PageParam {
  code?: string // 方案编号
  name?: string // 方案名称
  type?: number // 检测种类
  status?: number // 状态
}

/** MES 质检方案新增/修改 Request VO */
export interface MesQcTemplateSaveReqVO {
  id?: number // 编号
  code: string // 方案编号
  name: string // 方案名称
  types: number[] // 检测种类（1-IQC 2-IPQC 3-OQC 4-RQC，字典 mes_qc_type）
  status: number // 状态
  remark?: string // 备注
}

/** MES 质检方案 Response VO */
export interface MesQcTemplateRespVO {
  id: number // 编号
  code: string // 方案编号
  name: string // 方案名称
  types: number[] // 检测种类
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询质检方案分页 */
export const getTemplatePage = async (params: MesQcTemplatePageReqVO) => {
  return await request.get<PageResult<MesQcTemplateRespVO[]>>({
    url: `/mes/qc/template/page`,
    params
  })
}

/** 查询质检方案 */
export const getTemplate = async (id: number) => {
  return await request.get<MesQcTemplateRespVO>({ url: `/mes/qc/template/get?id=` + id })
}

/** 新增质检方案 */
export const createTemplate = async (data: MesQcTemplateSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/template/create`, data })
}

/** 更新质检方案 */
export const updateTemplate = async (data: MesQcTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/template/update`, data })
}

/** 删除质检方案 */
export const deleteTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/template/delete?id=` + id })
}

/** 导出质检方案 Excel */
export const exportTemplate = async (params: MesQcTemplatePageReqVO) => {
  return await request.download({ url: `/mes/qc/template/export-excel`, params })
}
