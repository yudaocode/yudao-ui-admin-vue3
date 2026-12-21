import request from '@/config/axios'

/** 套红模板 Response VO */
export interface OaOfficialDocTemplateRespVO {
  id?: number // 编号
  name?: string // 模板名称
  authorityName?: string // 红头名称
  fontSize?: number // 红头字号
  noPrefix?: string // 发文字号前缀
  sealPicUrl?: string // 印章图片地址
  separatorType?: number // 分隔线类型
  status?: number // 状态
  sort?: number // 显示顺序
  remark?: string // 备注
  creator?: string // 创建人编号
  createTime?: Date // 创建时间
}

/** 套红模板新增/修改 Request VO */
export interface OaOfficialDocTemplateSaveReqVO {
  id?: number // 编号
  name?: string // 模板名称
  authorityName?: string // 红头名称
  fontSize?: number // 红头字号
  noPrefix?: string // 发文字号前缀
  sealPicUrl?: string // 印章图片地址
  separatorType?: number // 分隔线类型
  status?: number // 状态
  sort?: number // 显示顺序
  remark?: string // 备注
}

/** 套红模板分页 Request VO */
export interface OaOfficialDocTemplatePageReqVO extends PageParam {
  name?: string // 模板名称
  status?: number // 状态
}

/** 查询套红模板分页 */
export const getTemplatePage = (params: OaOfficialDocTemplatePageReqVO) => {
  return request.get<PageResult<OaOfficialDocTemplateRespVO>>({
    url: '/oa/officialdoc-template/page',
    params
  })
}

/** 查询套红模板 */
export const getTemplate = (id: number) => {
  return request.get<OaOfficialDocTemplateRespVO>({
    url: '/oa/officialdoc-template/get',
    params: { id }
  })
}

/** 新增套红模板 */
export const createTemplate = (data: OaOfficialDocTemplateSaveReqVO) => {
  return request.post<number>({ url: '/oa/officialdoc-template/create', data })
}

/** 更新套红模板 */
export const updateTemplate = (data: OaOfficialDocTemplateSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/officialdoc-template/update', data })
}

/** 删除套红模板 */
export const deleteTemplate = (id: number) => {
  return request.delete<boolean>({ url: '/oa/officialdoc-template/delete', params: { id } })
}

/** 查询套红模板精简列表 */
export const getSimpleTemplateList = () => {
  return request.get<OaOfficialDocTemplateRespVO[]>({ url: '/oa/officialdoc-template/simple-list' })
}
