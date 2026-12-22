import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'
import type { HrmAttendanceShift, HrmAttendanceSpecialDate } from '@/api/hrm/attendance/group'
import type { HrmInsuranceSchemeProjectSaveReqVO } from '@/api/hrm/insurance/scheme'
import type { HrmPerformancePlanRespVO, PerformanceReviewStageVO } from '@/api/hrm/performance/plan'
import type { HrmSalaryGroupRespVO } from '@/api/hrm/salary/config/group'
import dayjs from 'dayjs'

import {
  AGE_UNLIMITED_VALUE,
  DICT_TYPE,
  HRM_WEEK_OPTIONS,
  HrmAttendanceHolidayType,
  HrmAttendanceLateEarlyDeductMethod,
  HrmEmployeeChangeTypeOptions,
  HrmEmployeeContractStatusOptions,
  HrmEmployeeContractTypeOptions,
  HrmEmployeeIdTypeOptions,
  HrmEmployeeQuitReasonOptions,
  HrmEmployeeQuitTypeOptions,
  HrmEmployeeTeachingMethodOptions,
  HrmInsuranceProjectType,
  HrmPerformanceAppealTimeoutAction,
  HrmPerformanceCycleTypeOptions,
  HrmPerformanceQuotaSettingType,
  HrmPerformanceRaterType,
  SALARY_NEGOTIABLE_VALUE
} from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatDate, formatDateTime } from '@/utils/date'

/** 格式化 HRM 参保项目名称 */
export function formatHrmInsuranceProjectName(project: HrmInsuranceSchemeProjectSaveReqVO): string {
  if (
    project.type === HrmInsuranceProjectType.CUSTOM_SOCIAL_SECURITY ||
    project.type === HrmInsuranceProjectType.CUSTOM_PROVIDENT_FUND
  ) {
    return project.name || ''
  }
  return getDictLabel(DICT_TYPE.HRM_INSURANCE_PROJECT_TYPE, project.type) || ''
}

/** 格式化薪资组适用范围 */
export function formatSalaryGroupScope(salaryGroup: HrmSalaryGroupRespVO): string {
  return [...(salaryGroup.deptNames || []), ...(salaryGroup.employeeNames || [])].join('、')
}

/** 格式化 HRM 年月 */
export function formatHrmYearMonth(year?: number | null, month?: number | null): string {
  if (!year || !month) {
    return ''
  }
  return `${year}-${String(month).padStart(2, '0')}`
}

/** 格式化 HRM 月份；数字 0 视为空 */
export function formatHrmMonth(value?: dayjs.ConfigType): string {
  return value ? formatDate(value, 'YYYY-MM') : ''
}

/** 格式化 HRM 分析项的字典分类 */
export function formatHrmAnalysisDictType(
  dictType: DICT_TYPE,
  type: number | null | undefined
): string {
  return type == null ? '未填写' : getDictLabel(dictType, type) || '未知'
}

/** 格式化 HRM 分析项的区间分类 */
export function formatHrmAnalysisRangeType(
  rangeNames: Record<number, string>,
  type: number | null | undefined
): string {
  return type == null ? '未填写' : rangeNames[type] || '未知'
}

/** 格式化考勤星期 */
export function formatHrmAttendanceWeeks(weeks?: number[]): string {
  return (
    weeks
      ?.map((week) => HRM_WEEK_OPTIONS.find((item) => item.value === week)?.label)
      .filter(Boolean)
      .join('、') || ''
  )
}

/** 格式化考勤特殊日期 */
export function formatHrmAttendanceSpecialDate(
  specialDate: HrmAttendanceSpecialDate,
  shifts?: HrmAttendanceShift[]
): string {
  if (specialDate.type === HrmAttendanceHolidayType.REST) {
    return '休息'
  }
  const week = specialDate.date ? dayjs(specialDate.date).day() || 7 : undefined
  const shift = shifts?.find((item) => week && item.weeks.includes(week)) || shifts?.[0]
  return shift ? `${shift.startTime} - ${shift.endTime}` : '上班'
}

/** 格式化迟到早退扣款单位 */
export function formatHrmAttendanceDeductUnit(method: number): string {
  if (method === HrmAttendanceLateEarlyDeductMethod.BY_MINUTE) {
    return '分钟'
  }
  if (method === HrmAttendanceLateEarlyDeductMethod.BY_COUNT) {
    return '次'
  }
  return '月'
}

/** 格式化考勤班次工作时长 */
export function formatHrmAttendanceShiftDuration(shift: HrmAttendanceShift): string {
  let duration = getTimeRangeMinutes(shift.startTime, shift.endTime)
  if (shift.excludeRestTime) {
    duration -= getTimeRangeMinutes(shift.restStartTime, shift.restEndTime)
  }
  duration = Math.max(duration, 0)
  return `${Math.floor(duration / 60)} 小时 ${duration % 60} 分钟`
}

/** 格式化 HRM 日期；数字 0 视为空 */
export function formatHrmDate(value?: dayjs.ConfigType): string {
  return value ? formatDate(value) : ''
}

/** 格式化 HRM 日期时间；数字 0 视为空 */
export function formatHrmDateTime(value?: dayjs.ConfigType): string {
  return value ? formatDateTime(value) : ''
}

/** 格式化 HRM 日期范围，用「 至 」连接；数字 0 视为空，起止都为空时返回空串 */
export function formatHrmDateRange(
  startDate?: dayjs.ConfigType,
  endDate?: dayjs.ConfigType
): string {
  const startText = formatHrmDate(startDate)
  const endText = formatHrmDate(endDate)
  return startText || endText ? `${startText} 至 ${endText}` : ''
}

/** 格式化绩效评分人层级 */
export function formatHrmPerformanceRaterLevel(
  raterType: number | undefined,
  level: number
): string {
  if (raterType === HrmPerformanceRaterType.SUPERIOR) {
    return level === 1 ? '直属上级' : `第 ${level} 级上级`
  }
  return level === 1 ? '直属部门负责人' : `第 ${level} 级部门负责人`
}

/** 格式化绩效评分阶段名称 */
export function formatHrmPerformanceReviewStageName(stage: PerformanceReviewStageVO): string {
  if (stage.rater?.type === HrmPerformanceRaterType.SELF) {
    return '员工自评'
  }
  if (
    stage.rater?.type === HrmPerformanceRaterType.SUPERIOR ||
    stage.rater?.type === HrmPerformanceRaterType.DEPT_LEADER
  ) {
    return `${formatHrmPerformanceRaterLevel(stage.rater.type, stage.rater.level || 1)}评分`
  }
  return '指定员工评分'
}

/** 格式化绩效计划周期 */
export function formatHrmPerformancePlanCycle(
  plan: Pick<HrmPerformancePlanRespVO, 'cycle' | 'quarter'>
): string {
  return [plan.cycle, plan.quarter ? `第 ${plan.quarter} 季度` : ''].filter(Boolean).join(' / ')
}

/** 格式化绩效考核周期类型 */
export function formatHrmPerformanceCycleType(type?: number): string {
  return HrmPerformanceCycleTypeOptions.find((item) => item.value === type)?.label || ''
}

/** 格式化绩效指标制定方式 */
export function formatHrmPerformanceQuotaSettingType(type?: number): string {
  if (type === HrmPerformanceQuotaSettingType.SYSTEM) {
    return '系统制定'
  }
  return type === HrmPerformanceQuotaSettingType.EMPLOYEE ? '员工制定' : ''
}

/** 格式化绩效申诉超期处理方式 */
export function formatHrmPerformanceAppealTimeout(
  plan: Pick<
    HrmPerformancePlanRespVO,
    'resultConfirmation' | 'appealTimeoutDays' | 'appealTimeoutAction'
  >
): string {
  if (!plan.resultConfirmation || !plan.appealTimeoutDays) {
    return ''
  }
  const action = {
    [HrmPerformanceAppealTimeoutAction.REJECT]: '自动拒绝',
    [HrmPerformanceAppealTimeoutAction.APPROVE]: '自动通过'
  }[plan.appealTimeoutAction || 0]
  return action ? `超过 ${plan.appealTimeoutDays} 天未处理，${action}` : ''
}

/** 格式化绩效评分人类型 */
export function formatHrmPerformanceRaterType(type?: number): string {
  return (
    {
      [HrmPerformanceRaterType.SUPERIOR]: '上级',
      [HrmPerformanceRaterType.DEPT_LEADER]: '部门负责人',
      [HrmPerformanceRaterType.SPECIFIED]: '指定评分人',
      [HrmPerformanceRaterType.SELF]: '被考核人'
    }[type || 0] || ''
  )
}

/** 格式化员工证件类型 */
export function formatEmployeeIdType(value?: number): string {
  return HrmEmployeeIdTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工异动类型 */
export function formatEmployeeChangeType(value?: number): string {
  return HrmEmployeeChangeTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工教学方式 */
export function formatEmployeeTeachingMethod(value?: number): string {
  return HrmEmployeeTeachingMethodOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工合同类型 */
export function formatEmployeeContractType(value?: number): string {
  return HrmEmployeeContractTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工合同状态 */
export function formatEmployeeContractStatus(value?: number): string {
  return HrmEmployeeContractStatusOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工离职类型 */
export function formatEmployeeQuitType(value?: number): string {
  return HrmEmployeeQuitTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化员工离职原因 */
export function formatEmployeeQuitReason(value?: number): string {
  return HrmEmployeeQuitReasonOptions.find((item) => item.value === value)?.label || ''
}

/** 格式化 HRM 是否值 */
export function formatHrmYesNo(value?: boolean | null): string {
  if (value === undefined || value === null) {
    return ''
  }
  return value ? '是' : '否'
}

/** 格式化招聘职位薪资范围 */
export function formatRecruitPostSalary(
  post: Pick<HrmRecruitPostRespVO, 'minSalary' | 'maxSalary' | 'salaryUnit'>
): string {
  if (post.minSalary === SALARY_NEGOTIABLE_VALUE && post.maxSalary === SALARY_NEGOTIABLE_VALUE) {
    return '面议'
  }
  const salaryRange = [post.minSalary, post.maxSalary]
    .filter((salary) => salary !== undefined && salary !== null)
    .join('-')
  if (!salaryRange) {
    return ''
  }
  const salaryUnit =
    post.salaryUnit !== undefined && post.salaryUnit !== null
      ? getDictLabel(DICT_TYPE.HRM_RECRUIT_SALARY_UNIT, post.salaryUnit)
      : ''
  return [salaryRange, salaryUnit].filter(Boolean).join(' ')
}

/** 格式化招聘职位年龄要求 */
export function formatRecruitPostAge(
  post: Pick<HrmRecruitPostRespVO, 'minAge' | 'maxAge'>
): string {
  if (post.minAge === AGE_UNLIMITED_VALUE && post.maxAge === AGE_UNLIMITED_VALUE) {
    return '不限'
  }
  const hasMinAge = post.minAge !== undefined && post.minAge !== null
  const hasMaxAge = post.maxAge !== undefined && post.maxAge !== null
  if (hasMinAge && hasMaxAge) {
    return `${post.minAge}-${post.maxAge}`
  }
  if (hasMinAge) {
    return `${post.minAge} 岁以上`
  }
  if (hasMaxAge) {
    return `${post.maxAge} 岁以下`
  }
  return ''
}

/** 格式化招聘职位进度百分比 */
export function formatRecruitPostSchedule(post: HrmRecruitPostRespVO): string {
  return post.recruitSchedule === undefined || post.recruitSchedule === null
    ? ''
    : `${post.recruitSchedule}%`
}

/** 格式化招聘职位进度 */
export function formatRecruitPostProgress(
  post: Pick<HrmRecruitPostRespVO, 'hasEntryNum' | 'recruitNum' | 'recruitSchedule'>
): string {
  const joinedCount = post.hasEntryNum ?? 0
  const recruitCount = post.recruitNum ?? 0
  if (!recruitCount) {
    return `${joinedCount} / ${recruitCount}`
  }
  return `${joinedCount} / ${recruitCount}（${post.recruitSchedule ?? 0}%）`
}

/** 计算时间范围的分钟数 */
function getTimeRangeMinutes(startTime?: string, endTime?: string): number {
  if (!startTime || !endTime) {
    return 0
  }
  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)
  const start = startHour * 60 + startMinute
  let end = endHour * 60 + endMinute
  if (end <= start) {
    end += 24 * 60
  }
  return end - start
}
