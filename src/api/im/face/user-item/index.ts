import request from '@/config/axios'

/** IM 个人表情 Response VO */
export interface ImFaceUserItemRespVO {
  id: number // 编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
}

/** IM 个人表情新增 Request VO */
export interface ImFaceUserItemSaveReqVO {
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
}

/** 查询当前用户的个人表情列表 */
export const getFaceUserItemList = () => {
  return request.get<ImFaceUserItemRespVO[]>({ url: '/im/face-user-item/list' })
}

/** 新增个人表情 */
export const createFaceUserItem = (data: ImFaceUserItemSaveReqVO) => {
  return request.post<number>({ url: '/im/face-user-item/create', data })
}

/** 删除个人表情 */
export const deleteFaceUserItem = (id: number) => {
  return request.delete<boolean>({ url: '/im/face-user-item/delete', params: { id } })
}
