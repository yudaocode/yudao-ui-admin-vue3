import request from '@/config/axios'

/** 动态表单分页查询 Request VO */
export interface BpmFormPageReqVO extends PageParam {
  name?: string // 表单名称
}

/** 动态表单新增/修改 Request VO */
export interface BpmFormSaveReqVO {
  id?: number // 表单编号
  name: string // 表单名
  conf: string // 表单的配置，JSON 字符串
  fields: string[] // 表单项的数组，JSON 字符串的数组
  status: number // 表单状态
  remark?: string // 备注
}

/** 动态表单 Response VO */
export interface BpmFormRespVO {
  id: number // 表单编号
  name: string // 表单名
  conf: string // 表单的配置，JSON 字符串
  fields: string[] // 表单项的数组，JSON 字符串的数组
  status: number // 表单状态
  remark: string // 备注
  createTime: string // 创建时间
}

/** 创建工作流的表单定义 */
export const createForm = async (data: BpmFormSaveReqVO) => {
  return await request.post<number>({
    url: '/bpm/form/create',
    data: data
  })
}

/** 更新工作流的表单定义 */
export const updateForm = async (data: BpmFormSaveReqVO) => {
  return await request.put<boolean>({
    url: '/bpm/form/update',
    data: data
  })
}

/** 删除工作流的表单定义 */
export const deleteForm = async (id: number) => {
  return await request.delete<boolean>({
    url: '/bpm/form/delete?id=' + id
  })
}

/** 获得工作流的表单定义 */
export const getForm = async (id: number) => {
  return await request.get<BpmFormRespVO>({
    url: '/bpm/form/get?id=' + id
  })
}

/** 获得工作流的表单定义分页 */
export const getFormPage = async (params: BpmFormPageReqVO) => {
  return await request.get<PageResult<BpmFormRespVO[]>>({
    url: '/bpm/form/page',
    params
  })
}

/** 获得动态表单的精简列表（后端只返回 id、name） */
export const getSimpleFormList = async () => {
  return await request.get<Pick<BpmFormRespVO, 'id' | 'name'>[]>({
    url: '/bpm/form/simple-list'
  })
}
