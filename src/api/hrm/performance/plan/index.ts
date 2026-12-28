import type { AssessmentConfigVO } from '@/api/hrm/performance/config/assessment-template'
import type { HrmPerformanceResultTemplateLevel } from '@/api/hrm/performance/config/result-template'
import request from '@/config/axios'

/** 绩效计划处理节点 VO */
export interface PerformanceHandlerStageVO {
  type?: number // 处理人类型
  level?: number // 上级或部门层级
  employeeId?: number // 指定处理员工编号
}

/** 绩效计划评分阶段 VO */
export interface PerformanceReviewStageVO {
  name?: string // 阶段名称
  rater?: PerformanceHandlerStageVO // 评分人
  weight?: number // 阶段权重
  scoringType?: number // 评分方式
  visibleContent?: number // 可见内容
  requiredSetting?: boolean // 评语是否必填
  rejectAuthority?: boolean // 是否允许驳回
}

/** 绩效计划考评范围 VO */
export interface PerformanceScopeVO {
  type?: number // 范围类型
  employeeIds?: number[] // 员工编号列表
  deptIds?: number[] // 部门编号列表
  employeeType?: number // 聘用形式
  employeeStatuses?: number[] // 员工状态列表
}

/** 绩效计划结果配置快照 VO */
export interface PerformanceResultConfigVO {
  name: string // 结果模板名称
  levels: HrmPerformanceResultTemplateLevel[] // 结果等级列表
}

/** 绩效计划 VO */
export interface HrmPerformancePlanRespVO {
  id: number // 编号
  name: string // 计划名称
  cycleType?: number // 考核周期类型
  cycle?: string // 考核周期
  quarter?: number // 季度
  startTime?: Date | number // 开始日期
  endTime?: Date | number // 结束日期
  description?: string // 考核说明
  scopes?: PerformanceScopeVO[] // 考评范围列表
  assessmentTemplateId?: number // 考核模板编号
  assessmentConfig?: AssessmentConfigVO // 考核配置快照
  resultTemplateId?: number // 结果模板编号
  resultConfig?: PerformanceResultConfigVO // 结果配置快照
  quotaSettingType?: number // 指标设置类型
  targetConfirmation?: boolean // 是否需要目标确认
  targetConfirmationStage?: PerformanceHandlerStageVO // 目标确认节点
  reviewStages?: PerformanceReviewStageVO[] // 评分阶段列表
  resultAudit?: boolean // 是否需要结果审核
  resultAuditStages?: PerformanceHandlerStageVO[] // 结果审核节点列表
  resultConfirmation?: boolean // 是否需要结果确认
  appealStages?: PerformanceHandlerStageVO[] // 申诉处理节点列表
  appealTimeoutDays?: number // 申诉超期天数
  appealTimeoutAction?: number // 申诉超期处理方式
  syncToSalary?: boolean // 是否同步薪资
  paidForMonth?: string // 计薪月份
  assessmentTemplateName?: string // 考核模板名称
  resultTemplateName?: string // 结果模板名称
  stageType?: number // 阶段状态
  status?: number // 计划状态
  operationType?: number // 当前操作阶段
  terminateTime?: Date // 终止时间
  employeeCount?: number // 员工数量
  finishedCount?: number // 已完成数量
  scoringReady?: boolean // 是否可开始评分
  interviewReady?: boolean // 是否可开始面谈
  archiveReady?: boolean // 是否可归档
  stageCountMap?: Record<number, number> // 各阶段员工数量
  createTime?: Date // 创建时间
}

/** HRM 绩效计划保存 Request VO */
export interface HrmPerformancePlanSaveReqVO {
  id?: number // 编号
  name: string // 计划名称
  cycleType?: number // 考核周期类型
  cycle?: string // 考核周期
  quarter?: number // 季度
  startTime?: Date | number // 开始日期
  endTime?: Date | number // 结束日期
  description?: string // 考核说明
  scopes?: PerformanceScopeVO[] // 考评范围列表
  assessmentTemplateId?: number // 考核模板编号
  assessmentConfig?: AssessmentConfigVO // 考核配置快照
  resultTemplateId?: number // 结果模板编号
  resultConfig?: PerformanceResultConfigVO // 结果配置快照
  quotaSettingType?: number // 指标设置类型，参见 HrmPerformanceQuotaSettingTypeEnum 枚举
  targetConfirmation?: boolean // 是否需要目标确认
  targetConfirmationStage?: PerformanceHandlerStageVO // 目标确认节点
  reviewStages?: PerformanceReviewStageVO[] // 评分阶段列表
  resultAudit?: boolean // 是否需要结果审核
  resultAuditStages?: PerformanceHandlerStageVO[] // 结果审核节点列表
  resultConfirmation?: boolean // 是否需要结果确认
  appealStages?: PerformanceHandlerStageVO[] // 申诉处理节点列表
  appealTimeoutDays?: number // 申诉超期天数
  appealTimeoutAction?: number // 申诉超期处理方式，参见 HrmPerformanceAppealTimeoutActionEnum 枚举
  syncToSalary?: boolean // 是否同步薪资
  paidForMonth?: string // 计薪月份
}

/** 绩效阶段统计 VO */
export interface HrmPerformancePlanStageCountRespVO {
  stageType?: number // 阶段状态
  count?: number // 员工数量
}

/** 绩效等级统计 VO */
export interface HrmPerformancePlanResultLevelCountRespVO {
  levelName?: string // 结果等级
  count?: number // 员工数量
}

/** HRM 绩效计划分页 Request VO */
export interface HrmPerformancePlanPageReqVO extends PageParam {
  name?: string // 绩效计划名称
  status?: number // 绩效计划状态
  stageType?: number // 阶段状态
}

/** 新增绩效计划 */
export const createPerformancePlan = async (data: HrmPerformancePlanSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/performance/plan/create', data })
}

/** 更新绩效计划 */
export const updatePerformancePlan = async (data: HrmPerformancePlanSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/performance/plan/update', data })
}

/** 删除绩效计划 */
export const deletePerformancePlan = async (id: number) => {
  return await request.delete<boolean>({ url: '/hrm/performance/plan/delete?id=' + id })
}

/** 查询绩效计划 */
export const getPerformancePlan = async (id: number) => {
  return await request.get<HrmPerformancePlanRespVO>({ url: '/hrm/performance/plan/get?id=' + id })
}

/** 查询绩效计划分页 */
export const getPerformancePlanPage = async (params: HrmPerformancePlanPageReqVO) => {
  return await request.get<PageResult<HrmPerformancePlanRespVO>>({
    url: '/hrm/performance/plan/page',
    params
  })
}

/** 启动绩效计划 */
export const startPerformancePlan = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/performance/plan/start?id=' + id })
}

/** 开启绩效评分 */
export const openPerformancePlanScoring = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/performance/plan/open-scoring?id=' + id })
}

/** 发起绩效面谈 */
export const startPerformancePlanInterview = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/performance/plan/start-interview?id=' + id })
}

/** 归档绩效计划 */
export const archivePerformancePlan = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/performance/plan/archive?id=' + id })
}

/** 终止绩效计划 */
export const terminatePerformancePlan = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/performance/plan/terminate?id=' + id })
}

/** 获得绩效计划状态统计 */
export const getPerformancePlanStatusCount = async (params: HrmPerformancePlanPageReqVO) => {
  return await request.get<Record<number, number>>({
    url: '/hrm/performance/plan/status-count',
    params
  })
}

/** 获得绩效计划阶段统计 */
export const getPerformancePlanStageCount = async (planId: number) => {
  return await request.get<HrmPerformancePlanStageCountRespVO[]>({
    url: '/hrm/performance/plan/stage-count?planId=' + planId
  })
}

/** 获得绩效计划等级统计 */
export const getPerformancePlanLevelCount = async (planId: number) => {
  return await request.get<HrmPerformancePlanResultLevelCountRespVO[]>({
    url: '/hrm/performance/plan/level-count?planId=' + planId
  })
}
