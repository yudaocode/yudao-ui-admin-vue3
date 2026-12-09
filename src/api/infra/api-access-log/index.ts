import request from '@/config/axios'

/** API 访问日志分页 Request VO */
export interface ApiAccessLogPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型
  applicationName?: string // 应用名
  requestUrl?: string // 请求地址，模糊匹配
  beginTime?: string[] // 开始时间
  duration?: number // 执行时长，大于等于，单位：毫秒
  resultCode?: number // 结果码
}

/** API 访问日志 Response VO */
export interface ApiAccessLogRespVO {
  id: number // 日志主键
  traceId: string // 链路追踪编号
  userId: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  applicationName: string // 应用名
  requestMethod: string // 请求方法名
  requestUrl: string // 请求地址
  requestParams?: string // 请求参数
  responseBody?: string // 响应结果
  userIp: string // 用户 IP
  userAgent: string // 浏览器 UA
  operateModule: string // 操作模块
  operateName: string // 操作名
  operateType: number // 操作分类
  beginTime: Date // 开始请求时间
  endTime: Date // 结束请求时间
  duration: number // 执行时长
  resultCode: number // 结果码
  resultMsg?: string // 结果提示
  createTime: Date // 创建时间
}

/** 查询 API 访问日志分页 */
export const getApiAccessLogPage = async (params: ApiAccessLogPageReqVO) => {
  return await request.get<PageResult<ApiAccessLogRespVO[]>>({
    url: '/infra/api-access-log/page',
    params
  })
}

/** 导出 API 访问日志 Excel */
export const exportApiAccessLog = async (params: ApiAccessLogPageReqVO) => {
  return await request.download<Blob>({ url: '/infra/api-access-log/export-excel', params })
}
