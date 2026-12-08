import request from '@/config/axios'

/** 管理后台 - IM 频道素材分页 Request VO */
export interface ImChannelMaterialPageReqVO extends PageParam {
  channelId?: number // 频道编号
  type?: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title?: string // 标题
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 频道素材新增 / 修改 Request VO */
export interface ImChannelMaterialSaveReqVO {
  id?: number // 编号（修改时必填）
  channelId: number // 频道编号
  type: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title: string // 标题
  coverUrl?: string // 封面图
  summary?: string // 摘要
  content?: string // 正文；富文本 HTML
  url?: string // 跳转链接；为空表示走客户端内置详情页
}

/** 管理后台 - IM 频道素材 Response VO */
export interface ImChannelMaterialRespVO {
  id: number // 编号
  channelId: number // 频道编号
  channelName?: string // 频道名称（关联查询填充）
  type: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title: string // 标题
  coverUrl?: string // 封面图
  summary?: string // 摘要
  content?: string // 正文；富文本 HTML
  url?: string // 跳转链接
  createTime: Date // 创建时间
}

/** 获得素材分页 */
export const getManagerChannelMaterialPage = async (params: ImChannelMaterialPageReqVO) => {
  return await request.get<PageResult<ImChannelMaterialRespVO[]>>({
    url: '/im/manager/channel-material/page',
    params
  })
}

/** 获得指定频道下的素材精简列表 */
export const getSimpleManagerChannelMaterialList = async (channelId: number) => {
  return await request.get<ImChannelMaterialRespVO[]>({
    url: '/im/manager/channel-material/simple-list',
    params: { channelId }
  })
}

/** 获得素材详情 */
export const getManagerChannelMaterial = async (id: number) => {
  return await request.get<ImChannelMaterialRespVO>({
    url: '/im/manager/channel-material/get',
    params: { id }
  })
}

/** 新增素材 */
export const createManagerChannelMaterial = async (data: ImChannelMaterialSaveReqVO) => {
  return await request.post<number>({ url: '/im/manager/channel-material/create', data })
}

/** 修改素材 */
export const updateManagerChannelMaterial = async (data: ImChannelMaterialSaveReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/channel-material/update', data })
}

/** 删除素材 */
export const deleteManagerChannelMaterial = async (id: number) => {
  return await request.delete<boolean>({
    url: '/im/manager/channel-material/delete',
    params: { id }
  })
}
