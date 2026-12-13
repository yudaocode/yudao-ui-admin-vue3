/** 操作日志时间线条目，CRM、HRM 的操作日志共用，只声明组件读取的字段 */
export interface OperateLogItem {
  id: number // 日志编号
  userName: string // 用户昵称
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  action?: string // 操作明细
  createTime: Date | string // 创建时间
}

export interface OperateLogProps {
  loading?: boolean // 是否加载中，加载中不显示空态
  logList?: OperateLogItem[] // 操作日志列表
}
