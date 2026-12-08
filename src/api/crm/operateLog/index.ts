import request from '@/config/axios'

/** CRM 操作日志 Request VO */
export interface CrmOperateLogPageReqVO extends PageParam {
  bizType: number // 数据类型，参见 CrmBizTypeEnum 枚举
  bizId: number // 数据编号
}

/** CRM 操作日志 Response VO */
export interface CrmOperateLogRespVO {
  id: number // 编号
  userId: number // 用户编号
  userName: string // 用户名称
  userType: number // 用户类型
  type: string // 操作模块类型
  subType: string // 操作名
  bizId: number // 操作模块业务编号
  action: string // 操作内容
  extra?: string // 拓展字段
  createTime: Date // 创建时间
}

/** 获得操作日志 */
export const getOperateLogPage = async (params: CrmOperateLogPageReqVO) => {
  return await request.get<PageResult<CrmOperateLogRespVO[]>>({
    url: `/crm/operate-log/page`,
    params
  })
}
