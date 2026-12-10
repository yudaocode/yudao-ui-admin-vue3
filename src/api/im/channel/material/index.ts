import request from '@/config/axios'

/** IM 频道素材 Response VO */
export interface ImChannelMaterialRespVO {
  id: number // 编号
  channelId: number // 频道编号
  type: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举
  title: string // 标题
  coverUrl?: string // 封面图
  summary?: string // 摘要
  content?: string // 正文；富文本 HTML
  url?: string // 跳转链接
}

/** 查询素材 */
export const getChannelMaterial = (id: number) => {
  return request.get<ImChannelMaterialRespVO>({ url: '/im/channel/material/get', params: { id } })
}
