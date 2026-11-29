import request from '@/config/axios'

/** 分享记录 VO（管理端；分享码 password 任何接口都不返回，只在创建响应里返回一次，分页里是 passwordEnabled） */
export interface AjShareVO {
  id?: number
  code: string
  validDays: number // 有效天数：0 永久，其他为天数；字典 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  expireTime?: Date // 过期时间，永久有效为空
  url: string // 分享链接：应用内路径 /report/aj/share-link/{编码}，展示、复制前用 resolveShareUrl 补全
  reportCode: string
  reportName: string
  passwordEnabled: boolean // 是否设置了分享码
  createTime?: Date
  updateTime?: Date // 创建或最近一次延期
}

/** 分享分页查询条件 */
export interface AjSharePageReqVO extends PageParam {
  code?: string
  reportCode?: string
  reportName?: string
  validDays?: number
}

/** 创建分享请求 */
export interface AjShareCreateReqVO {
  reportCode: string
  validDays: number
  passwordEnabled: boolean // 是否设置分享码
  password?: string // 自定义分享码：开启分享码时生效，4 ~ 10 位字母或数字；不填时随机生成 4 位
}

/** 创建分享响应 */
export interface AjShareCreateRespVO {
  code: string
  url: string // 分享链接：应用内路径 /report/aj/share-link/{编码}，展示、复制前用 resolveShareUrl 补全
  password?: string // 分享码（自定义或随机 4 位），仅创建时返回一次，可能为空
  expireTime?: Date // 过期时间，永久有效为空
}

/** 分享延期请求 */
export interface AjShareDelayReqVO {
  id: number
  validDays: number // 延期的天数：1、7、30
}

// 创建分享（管理端）
export const createShare = async (data: AjShareCreateReqVO) => {
  return await request.post<AjShareCreateRespVO>({ url: '/report/aj/share/create', data })
}

// 查询分享分页
export const getSharePage = async (params: AjSharePageReqVO) => {
  return await request.get<PageResult<AjShareVO[]>>({ url: '/report/aj/share/page', params })
}

// 分享延期
export const delayShare = async (data: AjShareDelayReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/share/delay', data })
}

// 删除分享
export const deleteShare = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/share/delete?id=' + id })
}

// 批量删除分享
export const deleteShareList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/share/delete-list',
    params: { ids: ids.join(',') }
  })
}
