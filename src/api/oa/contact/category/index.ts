import request from '@/config/axios'

/** OA 联系人分类 Response VO */
export interface OaContactCategoryRespVO {
  id?: number // 分类编号
  name: string // 分类名称
  sort: number // 显示排序
  createTime?: Date // 创建时间
}

/** OA 联系人分类新增/修改 Request VO */
export interface OaContactCategorySaveReqVO {
  id?: number // 分类编号
  name: string // 分类名称
  sort: number // 显示排序
}

/** 查询联系人分类列表 */
export const getContactCategoryList = () => {
  return request.get<OaContactCategoryRespVO[]>({ url: '/oa/contact-category/list' })
}

/** 查询联系人分类详情 */
export const getContactCategory = (id: number) => {
  return request.get<OaContactCategoryRespVO>({ url: '/oa/contact-category/get', params: { id } })
}

/** 查询分类精简列表 */
export const getSimpleContactCategoryList = () => {
  return request.get<OaContactCategoryRespVO[]>({ url: '/oa/contact-category/simple-list' })
}

/** 新增联系人分类 */
export const createContactCategory = (data: OaContactCategorySaveReqVO) => {
  return request.post<number>({ url: '/oa/contact-category/create', data })
}

/** 更新联系人分类 */
export const updateContactCategory = (data: OaContactCategorySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/contact-category/update', data })
}

/** 删除联系人分类 */
export const deleteContactCategory = (id: number) => {
  return request.delete<boolean>({ url: '/oa/contact-category/delete', params: { id } })
}
