import request from '@/config/axios'

/** 回调通知分页 Request VO */
export interface PayNotifyTaskPageReqVO extends PageParam {
  appId?: number // 应用编号
  type?: number // 通知类型，参见 PayNotifyTypeEnum 枚举
  dataId?: number // 数据编号
  status?: number // 通知状态，参见 PayNotifyStatusEnum 枚举
  merchantOrderId?: string // 商户订单编号
  merchantRefundId?: string // 商户退款编号
  merchantTransferId?: string // 商户转账编号
  createTime?: string[] // 创建时间
}

/** 回调通知 Response VO */
export interface PayNotifyTaskRespVO {
  id: number // 任务编号
  appId: number // 应用编号
  appName?: string // 应用名称
  type: number // 通知类型，参见 PayNotifyTypeEnum 枚举
  dataId: number // 数据编号
  merchantOrderId?: string // 商户订单编号
  merchantRefundId?: string // 商户退款编号
  merchantTransferId?: string // 商户转账编号
  status: number // 通知状态，参见 PayNotifyStatusEnum 枚举
  nextNotifyTime: Date // 下一次通知时间
  lastExecuteTime: Date // 最后一次执行时间
  notifyTimes: number // 当前通知次数
  maxNotifyTimes: number // 最大可通知次数
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 回调通知的明细 Response VO */
export interface PayNotifyTaskDetailRespVO extends PayNotifyTaskRespVO {
  logs?: {
    id: number // 日志编号
    status: number // 通知状态，参见 PayNotifyStatusEnum 枚举
    notifyTimes: number // 当前通知次数
    response: string // HTTP 响应结果
    createTime: Date // 创建时间
  }[] // 回调日志列表
}

/** 查询回调通知详情 */
export const getNotifyTaskDetail = async (id: number) => {
  return await request.get<PayNotifyTaskDetailRespVO | null>({
    url: '/pay/notify/get-detail?id=' + id
  })
}

/** 查询回调通知分页 */
export const getNotifyTaskPage = async (params: PayNotifyTaskPageReqVO) => {
  return await request.get<PageResult<PayNotifyTaskRespVO>>({ url: '/pay/notify/page', params })
}
