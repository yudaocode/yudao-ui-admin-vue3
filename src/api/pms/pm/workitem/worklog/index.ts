import request from '@/config/axios'

/** 工作项工时记录新增/修改 Request VO */
export interface PmsWorkItemWorkLogSaveReqVO {
  id?: number // 工时记录编号
  workItemId: number // 工作项编号
  actualHours: number // 实际投入工时，单位：小时
  remainingHours?: number // 本次登记后的剩余工时，单位：小时
  description?: string // 工时说明
}

/** 项目工时报表 Request VO */
export interface PmsProjectWorkLogReportReqVO {
  projectId: number // 项目编号
  createTime: [string, string] // 工时登记时间范围
  iterationName?: string // 迭代名称
}

/** 工作项工时记录 Response VO */
export interface PmsWorkItemWorkLogRespVO {
  id: number // 工时记录编号
  workItemId: number // 工作项编号
  workItemName?: string // 工作项标题
  actualHours: number // 实际投入工时，单位：小时
  remainingHours: number // 本次登记后的剩余工时，单位：小时
  description?: string // 工时说明
  creatorUserId?: number // 登记人用户编号
  creatorUserName?: string // 登记人姓名
  createTime: number // 登记时间
  updateTime: number // 更新时间
}

/** 工作项工时汇总 Response VO */
export interface PmsWorkItemWorkLogSummaryRespVO {
  estimatedHours?: number // 预估工时，单位：小时
  actualHours: number // 已登记工时，单位：小时
  remainingHours?: number // 剩余工时，单位：小时
  records: PmsWorkItemWorkLogRespVO[] // 工时记录列表
}

/** 项目工时报表工作项明细 Response VO */
export interface PmsProjectWorkLogReportItemRespVO {
  workItemId: number // 工作项编号
  serialNumber: number // 项目内工作项序号
  name: string // 工作项标题
  type: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  totalHours: number // 工作项总工时
  dailyHours: Record<string, number> // 每日工时，键为日期，值为小时数
}

/** 项目工时报表迭代分组 Response VO */
export interface PmsProjectWorkLogReportGroupRespVO {
  iterationId?: number // 迭代编号，未规划事项为空
  iterationName: string // 迭代名称
  totalHours: number // 分组总工时
  items: PmsProjectWorkLogReportItemRespVO[] // 工作项列表
}

/** 项目工时报表 Response VO */
export interface PmsProjectWorkLogReportRespVO {
  dates: string[] // 报表日期列表
  totalHours: number // 总工时
  groups: PmsProjectWorkLogReportGroupRespVO[] // 迭代分组
}

/** 查询工作项工时记录 */
export const getWorkItemWorkLog = async (id: number) => {
  return await request.get<PmsWorkItemWorkLogRespVO>({
    url: '/pms/pm/work-item-work-log/get',
    params: { id }
  })
}

/** 查询工作项工时汇总 */
export const getWorkItemWorkLogSummary = async (workItemId: number) => {
  return await request.get<PmsWorkItemWorkLogSummaryRespVO>({
    url: '/pms/pm/work-item-work-log/summary',
    params: { workItemId }
  })
}

/** 新增工作项工时记录 */
export const createWorkItemWorkLog = async (data: PmsWorkItemWorkLogSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/work-item-work-log/create', data })
}

/** 更新工作项工时记录 */
export const updateWorkItemWorkLog = async (data: PmsWorkItemWorkLogSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item-work-log/update', data })
}

/** 查询项目工时报表 */
export const getProjectWorkItemWorkLogReport = async (params: PmsProjectWorkLogReportReqVO) => {
  return await request.get<PmsProjectWorkLogReportRespVO>({
    url: '/pms/pm/work-item-work-log/project-report',
    params
  })
}
