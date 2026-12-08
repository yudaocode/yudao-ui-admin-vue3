import request from '@/config/axios'
import type { DiyPagePropertyRespVO } from '@/api/mall/promotion/diy/page'

/** 装修模板分页 Request VO */
export interface DiyTemplatePageReqVO extends PageParam {
  name?: string // 模板名称
  used?: boolean // 是否使用
  usedTime?: string[] // 使用时间
  createTime?: string[] // 创建时间
}

/** 装修模板 Response VO */
export interface DiyTemplateRespVO {
  name: string // 模板名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修模板编号
  createTime: Date // 创建时间
  used: boolean // 是否使用
  usedTime?: Date // 使用时间
}

/** 装修模板创建 Request VO */
export interface DiyTemplateCreateReqVO {
  name: string // 模板名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
}

/** 装修模板更新 Request VO */
export interface DiyTemplateUpdateReqVO {
  name: string // 模板名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修模板编号
}

/** 装修模板属性 Response VO */
export interface DiyTemplatePropertyRespVO {
  name: string // 模板名称
  remark?: string // 备注
  previewPicUrls?: string[] // 预览图
  id: number // 装修模板编号
  property: string // 模板属性，JSON 格式
  pages: DiyPagePropertyRespVO[] // 模板页面
}

/** 装修模板属性更新 Request VO */
export interface DiyTemplatePropertyUpdateRequestVO {
  id: number // 装修模板编号
  property: string // 模板属性，JSON 格式
}

/** 获得装修模板分页 */
export const getDiyTemplatePage = async (params: DiyTemplatePageReqVO) => {
  return await request.get<PageResult<DiyTemplateRespVO[]>>({
    url: '/promotion/diy-template/page',
    params
  })
}

/** 获得装修模板 */
export const getDiyTemplate = async (id: number) => {
  return await request.get<DiyTemplateRespVO>({ url: '/promotion/diy-template/get?id=' + id })
}

/** 创建装修模板 */
export const createDiyTemplate = async (data: DiyTemplateCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/diy-template/create', data })
}

/** 更新装修模板 */
export const updateDiyTemplate = async (data: DiyTemplateUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/diy-template/update', data })
}

/** 删除装修模板 */
export const deleteDiyTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/diy-template/delete?id=' + id })
}

/** 使用装修模板 */
export const useDiyTemplate = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/diy-template/use?id=' + id })
}

/** 获得装修模板属性 */
export const getDiyTemplateProperty = async (id: number) => {
  return await request.get<DiyTemplatePropertyRespVO>({
    url: '/promotion/diy-template/get-property?id=' + id
  })
}

/** 更新装修模板属性 */
export const updateDiyTemplateProperty = async (data: DiyTemplatePropertyUpdateRequestVO) => {
  return await request.put<boolean>({ url: '/promotion/diy-template/update-property', data })
}
