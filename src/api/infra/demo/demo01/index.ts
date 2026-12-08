import request from '@/config/axios'

/** 示例联系人分页 Request VO */
export interface Demo01ContactPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  createTime?: string[] // 创建时间
}

/** 示例联系人新增/修改 Request VO */
export interface Demo01ContactSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生年
  description: string // 简介
  avatar?: string // 头像
}

/** 示例联系人 Response VO */
export interface Demo01ContactRespVO {
  id: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生年
  description: string // 简介
  avatar?: string // 头像
  createTime: Date // 创建时间
}

/** 查询示例联系人分页 */
export const getDemo01ContactPage = async (params: Demo01ContactPageReqVO) => {
  return await request.get<PageResult<Demo01ContactRespVO[]>>({
    url: `/infra/demo01-contact/page`,
    params
  })
}

/** 查询示例联系人详情 */
export const getDemo01Contact = async (id: number) => {
  return await request.get<Demo01ContactRespVO>({ url: `/infra/demo01-contact/get?id=` + id })
}

/** 新增示例联系人 */
export const createDemo01Contact = async (data: Demo01ContactSaveReqVO) => {
  return await request.post<number>({ url: `/infra/demo01-contact/create`, data })
}

/** 修改示例联系人 */
export const updateDemo01Contact = async (data: Demo01ContactSaveReqVO) => {
  return await request.put<boolean>({ url: `/infra/demo01-contact/update`, data })
}

/** 删除示例联系人 */
export const deleteDemo01Contact = async (id: number) => {
  return await request.delete<boolean>({ url: `/infra/demo01-contact/delete?id=` + id })
}

/** 批量删除示例联系人 */
export const deleteDemo01ContactList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/infra/demo01-contact/delete-list?ids=${ids.join(',')}`
  })
}

/** 导出示例联系人 Excel */
export const exportDemo01Contact = async (params: Demo01ContactPageReqVO) => {
  return await request.download<Blob>({ url: `/infra/demo01-contact/export-excel`, params })
}
