import request from '@/config/axios'

/** 定时任务分页 Request VO */
export interface JobPageReqVO extends PageParam {
  name?: string // 任务名称，模糊匹配
  status?: number // 任务状态，参见 JobStatusEnum 枚举
  handlerName?: string // 处理器的名字，模糊匹配
}

/** 定时任务创建/修改 Request VO */
export interface JobSaveReqVO {
  id?: number // 任务编号
  name: string // 任务名称
  handlerName: string // 处理器的名字
  handlerParam?: string // 处理器的参数
  cronExpression: string // CRON 表达式
  retryCount: number // 重试次数
  retryInterval: number // 重试间隔
  monitorTimeout?: number // 监控超时时间
}

/** 定时任务 Response VO */
export interface JobRespVO {
  id: number // 任务编号
  name: string // 任务名称
  status: number // 任务状态，参见 JobStatusEnum 枚举
  handlerName: string // 处理器的名字
  handlerParam?: string // 处理器的参数
  cronExpression: string // CRON 表达式
  retryCount: number // 重试次数
  retryInterval: number // 重试间隔
  monitorTimeout?: number // 监控超时时间
  createTime: Date // 创建时间
}

/** 查询定时任务分页 */
export const getJobPage = async (params: JobPageReqVO) => {
  return await request.get<PageResult<JobRespVO[]>>({ url: '/infra/job/page', params })
}

/** 查询定时任务 */
export const getJob = async (id: number) => {
  return await request.get<JobRespVO>({ url: '/infra/job/get?id=' + id })
}

/** 新增定时任务 */
export const createJob = async (data: JobSaveReqVO) => {
  return await request.post<number>({ url: '/infra/job/create', data })
}

/** 更新定时任务 */
export const updateJob = async (data: JobSaveReqVO) => {
  return await request.put<boolean>({ url: '/infra/job/update', data })
}

/** 删除定时任务 */
export const deleteJob = async (id: number) => {
  return await request.delete<boolean>({ url: '/infra/job/delete?id=' + id })
}

/** 批量删除定时任务 */
export const deleteJobList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/infra/job/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出定时任务 Excel */
export const exportJob = async (params: JobPageReqVO) => {
  return await request.download<Blob>({ url: '/infra/job/export-excel', params })
}

/** 更新定时任务的状态 */
export const updateJobStatus = async (id: number, status: number) => {
  return await request.put<boolean>({ url: '/infra/job/update-status', params: { id, status } })
}

/** 触发定时任务 */
export const triggerJob = async (id: number) => {
  return await request.put<boolean>({ url: '/infra/job/trigger?id=' + id })
}

/** 查询定时任务的下 n 次执行时间 */
export const getJobNextTimes = async (id: number) => {
  return await request.get<Date[]>({ url: '/infra/job/get_next_times?id=' + id })
}

/** 同步定时任务 */
export const syncJob = async () => {
  return await request.post<boolean>({ url: '/infra/job/sync' })
}
