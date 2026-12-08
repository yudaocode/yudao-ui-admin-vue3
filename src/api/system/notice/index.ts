import request from '@/config/axios'

/** 通知公告分页 Request VO */
export interface NoticePageReqVO extends PageParam {
  title?: string // 通知公告名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告创建/修改 Request VO */
export interface NoticeSaveReqVO {
  id?: number // 岗位公告编号
  title: string // 公告标题
  type: number // 公告类型，参见 NoticeTypeEnum 枚举
  content: string // 公告内容
  status: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告信息 Response VO */
export interface NoticeRespVO {
  id: number // 通知公告序号
  title: string // 公告标题
  type: number // 公告类型，参见 NoticeTypeEnum 枚举
  content: string // 公告内容
  status: number // 状态，参见 CommonStatusEnum 枚举类
  createTime: Date // 创建时间
}

/** 查询通知公告分页 */
export const getNoticePage = async (params: NoticePageReqVO) => {
  return await request.get<PageResult<NoticeRespVO[]>>({ url: '/system/notice/page', params })
}

/** 查询通知公告详情 */
export const getNotice = async (id: number) => {
  return await request.get<NoticeRespVO>({ url: '/system/notice/get?id=' + id })
}

/** 新增通知公告 */
export const createNotice = async (data: NoticeSaveReqVO) => {
  return await request.post<number>({ url: '/system/notice/create', data })
}

/** 修改通知公告 */
export const updateNotice = async (data: NoticeSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/notice/update', data })
}

/** 删除通知公告 */
export const deleteNotice = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/notice/delete?id=' + id })
}

/** 批量删除通知公告 */
export const deleteNoticeList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/notice/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 推送通知公告，transport 为推送方式：WEBSOCKET、SSE */
export const pushNotice = async (id: number, transport: 'WEBSOCKET' | 'SSE' = 'WEBSOCKET') => {
  return await request.post<boolean>({
    url: '/system/notice/push?id=' + id + '&transport=' + transport
  })
}
