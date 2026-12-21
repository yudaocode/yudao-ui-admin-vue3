import request from '@/config/axios'

/** HRM 调薪项 VO */
export interface HrmSalaryChangeOptionVO {
  name: string // 薪资项名称
  code: number // 薪资项编码
}

/** HRM 调薪模板 VO */
export interface HrmSalaryChangeTemplateRespVO {
  id?: number // 调薪模板编号
  name: string // 模板名称
  defaultStatus: boolean // 是否默认模板
  options: HrmSalaryChangeOptionVO[] // 调薪项配置
  createTime?: Date // 创建时间
}

/** HRM 调薪模板新增/修改 Request VO */
export interface HrmSalaryChangeTemplateSaveReqVO {
  id?: number // 调薪模板编号
  name: string // 模板名称
  defaultStatus: boolean // 是否默认模板
  options: HrmSalaryChangeOptionVO[] // 调薪项配置
}

/** 查询调薪模板列表 */
export const getSalaryChangeTemplateList = async () => {
  return await request.get<HrmSalaryChangeTemplateRespVO[]>({
    url: '/hrm/salary/change-template/list'
  })
}

/** 获得调薪模板 */
export const getSalaryChangeTemplate = async (id: number) => {
  return await request.get<HrmSalaryChangeTemplateRespVO>({
    url: '/hrm/salary/change-template/get?id=' + id
  })
}

/** 新增调薪模板 */
export const createSalaryChangeTemplate = async (data: HrmSalaryChangeTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/salary/change-template/create', data })
}

/** 更新调薪模板 */
export const updateSalaryChangeTemplate = async (data: HrmSalaryChangeTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/salary/change-template/update', data })
}

/** 删除调薪模板 */
export const deleteSalaryChangeTemplate = async (id: number) => {
  return await request.delete<boolean>({
    url: '/hrm/salary/change-template/delete?id=' + id
  })
}
