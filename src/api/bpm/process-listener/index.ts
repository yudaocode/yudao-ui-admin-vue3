import request from '@/config/axios'

/** 流程监听器分页查询 Request VO */
export interface BpmProcessListenerPageReqVO extends PageParam {
  name?: string // 监听器名字
  type?: string // 监听器类型
  event?: string // 监听事件
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 流程监听器新增/修改 Request VO */
export interface BpmProcessListenerSaveReqVO {
  id?: number // 编号
  name: string // 监听器名字
  type: string // 监听器类型
  status: number // 监听器状态，参见 CommonStatusEnum 枚举
  event: string // 监听事件
  valueType: string // 监听器值类型
  value: string // 监听器值
}

/** 流程监听器 Response VO */
export interface BpmProcessListenerRespVO {
  id: number // 编号
  name: string // 监听器名字
  type: string // 监听器类型
  status: number // 监听器状态，参见 CommonStatusEnum 枚举
  event: string // 监听事件
  valueType: string // 监听器值类型
  value: string // 监听器值
  createTime?: Date // 创建时间
}

/** 查询流程监听器分页 */
export const getProcessListenerPage = async (params: BpmProcessListenerPageReqVO) => {
  return await request.get<PageResult<BpmProcessListenerRespVO>>({
    url: `/bpm/process-listener/page`,
    params
  })
}

/** 查询流程监听器 */
export const getProcessListener = async (id: number) => {
  return await request.get<BpmProcessListenerRespVO>({
    url: `/bpm/process-listener/get?id=` + id
  })
}

/** 新增流程监听器 */
export const createProcessListener = async (data: BpmProcessListenerSaveReqVO) => {
  return await request.post<number>({ url: `/bpm/process-listener/create`, data })
}

/** 更新流程监听器 */
export const updateProcessListener = async (data: BpmProcessListenerSaveReqVO) => {
  return await request.put<boolean>({ url: `/bpm/process-listener/update`, data })
}

/** 删除流程监听器 */
export const deleteProcessListener = async (id: number) => {
  return await request.delete<boolean>({ url: `/bpm/process-listener/delete?id=` + id })
}
