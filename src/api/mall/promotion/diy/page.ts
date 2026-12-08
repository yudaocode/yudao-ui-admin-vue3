import request from '@/config/axios'

/** 装修页面分页 Request VO */
export interface DiyPagePageReqVO extends PageParam {
  name?: string // 页面名称
  createTime?: string[] // 创建时间
}

/** 装修页面 Response VO */
export interface DiyPageRespVO {
  templateId?: number // 装修模板编号
  name: string // 页面名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修页面编号
  createTime: Date // 创建时间
}

/** 装修页面创建 Request VO */
export interface DiyPageCreateReqVO {
  templateId?: number // 装修模板编号
  name: string // 页面名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
}

/** 装修页面更新 Request VO */
export interface DiyPageUpdateReqVO {
  templateId?: number // 装修模板编号
  name: string // 页面名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修页面编号
}

/** 装修页面属性 Response VO */
export interface DiyPagePropertyRespVO {
  templateId?: number // 装修模板编号
  name: string // 页面名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修页面编号
  property?: string // 页面属性
}

/** 装修页面属性更新 Request VO */
export interface DiyPagePropertyUpdateRequestVO {
  id: number // 装修页面编号
  property: string // 页面属性，JSON 格式
}

/** 获得装修页面分页 */
export const getDiyPagePage = async (params: DiyPagePageReqVO) => {
  return await request.get<PageResult<DiyPageRespVO[]>>({ url: '/promotion/diy-page/page', params })
}

/** 获得装修页面 */
export const getDiyPage = async (id: number) => {
  return await request.get<DiyPageRespVO>({ url: '/promotion/diy-page/get?id=' + id })
}

/** 创建装修页面 */
export const createDiyPage = async (data: DiyPageCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/diy-page/create', data })
}

/** 更新装修页面 */
export const updateDiyPage = async (data: DiyPageUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/diy-page/update', data })
}

/** 删除装修页面 */
export const deleteDiyPage = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/diy-page/delete?id=' + id })
}

/** 获得装修页面属性 */
export const getDiyPageProperty = async (id: number) => {
  return await request.get<DiyPagePropertyRespVO>({
    url: '/promotion/diy-page/get-property?id=' + id
  })
}

/** 更新装修页面属性 */
export const updateDiyPageProperty = async (data: DiyPagePropertyUpdateRequestVO) => {
  return await request.put<boolean>({ url: '/promotion/diy-page/update-property', data })
}
