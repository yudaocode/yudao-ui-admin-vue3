import request from '@/config/axios'

/** API 错误日志分页 Request VO */
export interface ApiErrorLogPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型
  applicationName?: string // 应用名
  requestUrl?: string // 请求地址
  exceptionTime?: string[] // 异常发生时间
  processStatus?: number // 处理状态
}

/** API 错误日志 Response VO */
export interface ApiErrorLogRespVO {
  id: number // 编号
  traceId: string // 链路追踪编号
  userId: number // 用户编号
  userType: number // 用户类型
  applicationName: string // 应用名
  requestMethod: string // 请求方法名
  requestUrl: string // 请求地址
  requestParams: string // 请求参数
  userIp: string // 用户 IP
  userAgent: string // 浏览器 UA
  exceptionTime: Date // 异常发生时间
  exceptionName: string // 异常名
  exceptionMessage: string // 异常导致的消息
  exceptionRootCauseMessage: string // 异常导致的根消息
  exceptionStackTrace: string // 异常的栈轨迹
  exceptionClassName: string // 异常发生的类全名
  exceptionFileName: string // 异常发生的类文件
  exceptionMethodName: string // 异常发生的方法名
  exceptionLineNumber: number // 异常发生的方法所在行
  processStatus: number // 处理状态
  processTime: Date // 处理时间
  processUserId?: number // 处理用户编号
  createTime: Date // 创建时间
}

/** 查询 API 错误日志分页 */
export const getApiErrorLogPage = async (params: ApiErrorLogPageReqVO) => {
  return await request.get<PageResult<ApiErrorLogRespVO[]>>({
    url: '/infra/api-error-log/page',
    params
  })
}

/** 更新 API 错误日志的处理状态 */
export const updateApiErrorLogStatus = async (id: number, processStatus: number) => {
  return await request.put<boolean>({
    url: '/infra/api-error-log/update-status?id=' + id + '&processStatus=' + processStatus
  })
}

/** 导出 API 错误日志 Excel */
export const exportApiErrorLog = async (params: ApiErrorLogPageReqVO) => {
  return await request.download<Blob>({ url: '/infra/api-error-log/export-excel', params })
}
