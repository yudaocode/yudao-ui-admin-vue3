import request from '@/config/axios'

/** 会员标签分页 Request VO */
export interface MemberTagPageReqVO extends PageParam {
  name?: string // 标签名称
  createTime?: string[] // 创建时间
}

/** 会员标签创建 Request VO */
export interface MemberTagCreateReqVO {
  name: string // 标签名称
}

/** 会员标签更新 Request VO */
export interface MemberTagUpdateReqVO {
  id: number // 编号
  name: string // 标签名称
}

/** 会员标签 Response VO */
export interface MemberTagRespVO {
  id: number // 编号
  name: string // 标签名称
  createTime: Date // 创建时间
}

/** 创建会员标签 */
export const createTag = async (data: MemberTagCreateReqVO) => {
  return await request.post<number>({ url: '/member/tag/create', data })
}

/** 更新会员标签 */
export const updateTag = async (data: MemberTagUpdateReqVO) => {
  return await request.put<boolean>({ url: '/member/tag/update', data })
}

/** 删除会员标签 */
export const deleteTag = async (id: number) => {
  return await request.delete<boolean>({ url: '/member/tag/delete?id=' + id })
}

/** 获得会员标签 */
export const getMemberTag = async (id: number) => {
  return await request.get<MemberTagRespVO>({ url: '/member/tag/get?id=' + id })
}

/** 获取会员标签精简信息列表 */
export const getSimpleTagList = async () => {
  return await request.get<MemberTagRespVO[]>({ url: '/member/tag/list-all-simple' })
}

/** 获得会员标签分页 */
export const getTagPage = async (params: MemberTagPageReqVO) => {
  return await request.get<PageResult<MemberTagRespVO[]>>({ url: '/member/tag/page', params })
}
