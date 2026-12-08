import request from '@/config/axios'

/** 管理后台 - 公众号标签分页 Request VO */
export interface MpTagPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  name?: string // 标签名，模糊匹配
}

/** 管理后台 - 公众号标签创建 Request VO */
export interface MpTagCreateReqVO {
  name: string // 标签名
  accountId: number // 公众号账号的编号
}

/** 管理后台 - 公众号标签更新 Request VO */
export interface MpTagUpdateReqVO {
  name: string // 标签名
  id: number // 编号
}

/** 管理后台 - 公众号标签 Response VO */
export interface MpTagRespVO {
  name: string // 标签名
  id: number // 编号
  count: number // 此标签下粉丝数量
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号标签精简信息 Response VO */
export interface MpTagSimpleRespVO {
  id: number // 编号
  tagId: number // 公众号的标签编号
  name: string // 标签名称
}

/** 创建公众号标签 */
export const createTag = (data: MpTagCreateReqVO) => {
  return request.post<number>({
    url: '/mp/tag/create',
    data: data
  })
}

/** 更新公众号标签 */
export const updateTag = (data: MpTagUpdateReqVO) => {
  return request.put<boolean>({
    url: '/mp/tag/update',
    data: data
  })
}

/** 删除公众号标签 */
export const deleteTag = (id: number) => {
  return request.delete<boolean>({
    url: '/mp/tag/delete?id=' + id
  })
}

/** 获得公众号标签 */
export const getTag = (id: number) => {
  return request.get<MpTagRespVO>({
    url: '/mp/tag/get?id=' + id
  })
}

/** 获得公众号标签分页 */
export const getTagPage = (query: MpTagPageReqVO) => {
  return request.get<PageResult<MpTagRespVO[]>>({
    url: '/mp/tag/page',
    params: query
  })
}

/** 获取公众号标签精简信息列表 */
export const getSimpleTagList = () => {
  return request.get<MpTagSimpleRespVO[]>({
    url: '/mp/tag/list-all-simple'
  })
}

/** 同步公众号标签 */
export const syncTag = (accountId: number) => {
  return request.post<boolean>({
    url: '/mp/tag/sync?accountId=' + accountId
  })
}
