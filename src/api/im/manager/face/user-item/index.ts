import request from '@/config/axios'

/** 管理后台 - IM 用户表情分页 Request VO */
export interface ImFaceUserItemManagerPageReqVO extends PageParam {
  userId?: number // 所属用户编号
  name?: string // 表情名，模糊匹配
  createTime?: string[] // 添加时间
}

/** 管理后台 - IM 用户表情 Response VO */
export interface ImFaceUserItemManagerRespVO {
  id: number // 编号
  userId: number // 所属用户编号
  userNickname?: string // 所属用户昵称
  url: string // 表情图 URL
  name?: string // 表情名
  width?: number // 渲染宽度（像素）
  height?: number // 渲染高度（像素）
  createTime: Date // 添加时间
}

/** 查询用户表情分页 */
export const getManagerFaceUserItemPage = async (params: ImFaceUserItemManagerPageReqVO) => {
  return await request.get<PageResult<ImFaceUserItemManagerRespVO[]>>({
    url: '/im/manager/face-user-item/page',
    params
  })
}

/** 删除用户表情 */
export const deleteManagerFaceUserItem = async (id: number) => {
  return await request.delete<boolean>({
    url: '/im/manager/face-user-item/delete',
    params: { id }
  })
}
