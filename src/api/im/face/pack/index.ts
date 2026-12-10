import request from '@/config/axios'

/** IM 表情包项（用户端） */
export interface ImFacePackUserItemRespVO {
  id: number // 编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
}

/** IM 表情包（用户端） Response VO */
export interface ImFacePackUserRespVO {
  id: number // 编号
  name: string // 表情包名称
  icon?: string // 表情包图标
  items: ImFacePackUserItemRespVO[] // 表情列表
}

/** 查询启用的表情包列表（含表情） */
export const getFacePackList = () => {
  return request.get<ImFacePackUserRespVO[]>({ url: '/im/face-pack/list' })
}
