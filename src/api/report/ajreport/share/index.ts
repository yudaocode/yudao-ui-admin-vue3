import request from '@/config/axios'

/** 分享 Response VO：任何接口都不返回分享码，只返回 passwordEnabled */
export interface AjShareRespVO {
  id: number // 编号
  code: string // 分享编码
  validDays: number // 有效天数：0 永久，见 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  expireTime?: Date // 过期时间：永久有效时为空
  url: string // 分享链接：应用内路径，前端按当前站点和部署路径补全为完整地址
  reportCode: string // 报表编码
  reportName: string // 报表名称
  reportType?: string // 报表类型：打印模板为 print
  passwordEnabled: boolean // 是否设置了分享码
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间（创建或最近一次延期）
}

/** 分享分页 Request VO */
export interface AjSharePageReqVO extends PageParam {
  code?: string // 分享编码
  reportCode?: string // 报表编码，模糊匹配
  reportName?: string // 报表名称，模糊匹配
  validDays?: number // 有效天数，见 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
}

/** 分享创建 Request VO */
export interface AjShareCreateReqVO {
  reportCode: string // 报表编码
  validDays: number // 有效天数：0 永久，见 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  passwordEnabled: boolean // 是否设置分享码
  password?: string // 自定义分享码：开启分享码时生效，4 ~ 10 位字母或数字，区分大小写；不填时随机生成 4 位
}

/** 分享创建 Response VO */
export interface AjShareCreateRespVO {
  code: string // 分享编码
  url: string // 分享链接：应用内路径，前端按当前站点和部署路径补全为完整地址
  password?: string // 分享码：只在创建时返回一次，没有设置时为空
  expireTime?: Date // 过期时间：永久有效时为空
}

/** 分享延期 Request VO */
export interface AjShareDelayReqVO {
  id: number // 分享编号
  validDays: number // 延期天数：正数在原过期时间上顺延，0 改为永久有效
}

/** 新增分享 */
export const createShare = async (data: AjShareCreateReqVO) => {
  return await request.post<AjShareCreateRespVO>({ url: '/report/aj/share/create', data })
}

/** 查询分享分页 */
export const getSharePage = async (params: AjSharePageReqVO) => {
  return await request.get<PageResult<AjShareRespVO>>({ url: '/report/aj/share/page', params })
}

/** 延期分享 */
export const delayShare = async (data: AjShareDelayReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/share/delay', data })
}

/** 删除分享 */
export const deleteShare = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/share/delete', params: { id } })
}

/** 批量删除分享 */
export const deleteShareList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/share/delete-list',
    params: { ids: ids.join(',') }
  })
}
