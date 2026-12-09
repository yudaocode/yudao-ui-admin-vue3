import request from '@/config/axios'

/** 定时任务日志分页 Request VO */
export interface JobLogPageReqVO extends PageParam {
  jobId?: number // 任务编号
  handlerName?: string // 处理器的名字，模糊匹配
  beginTime?: string // 开始执行时间
  endTime?: string // 结束执行时间
  status?: number // 任务状态，参见 JobLogStatusEnum 枚举
}

/** 定时任务日志 Response VO */
export interface JobLogRespVO {
  id: number // 日志编号
  jobId: number // 任务编号
  handlerName: string // 处理器的名字
  handlerParam?: string // 处理器的参数
  executeIndex: number // 第几次执行
  beginTime: Date // 开始执行时间
  endTime?: Date // 结束执行时间
  duration?: number // 执行时长
  status: number // 任务状态，参见 JobLogStatusEnum 枚举
  result?: string // 结果数据
  createTime: Date // 创建时间
}

/** 查询定时任务日志分页 */
export const getJobLogPage = async (params: JobLogPageReqVO) => {
  return await request.get<PageResult<JobLogRespVO[]>>({ url: '/infra/job-log/page', params })
}

/** 查询定时任务日志 */
export const getJobLog = async (id: number) => {
  return await request.get<JobLogRespVO>({ url: '/infra/job-log/get?id=' + id })
}

/** 导出定时任务日志 Excel */
export const exportJobLog = async (params: JobLogPageReqVO) => {
  return await request.download<Blob>({ url: '/infra/job-log/export-excel', params })
}
