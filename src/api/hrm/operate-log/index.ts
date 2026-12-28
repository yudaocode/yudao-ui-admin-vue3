import request from '@/config/axios'

/** HRM 操作日志分页 Request VO */
export interface HrmOperateLogPageReqVO extends PageParam {
  bizType: number // 业务类型，参见 HrmBizTypeEnum 枚举
  bizId: number // 业务编号
}

/** HRM 操作日志 Response VO */
export interface HrmOperateLogRespVO {
  id: number // 日志编号
  userId: number // 操作用户编号
  userName: string // 操作用户名称
  userType: number // 操作用户类型
  type: string // 日志类型
  subType: string // 日志子类型
  bizId: number // 业务编号
  action: string // 操作内容
  extra?: string // 拓展字段
  createTime: Date // 操作时间
}

/** 查询操作日志分页 */
export const getOperateLogPage = async (params: HrmOperateLogPageReqVO) => {
  return await request.get<PageResult<HrmOperateLogRespVO>>({
    url: '/hrm/operate-log/page',
    params
  })
}
