import {
  HrmEmployeeChangeType,
  HrmEmployeeEntryStatus,
  HrmPerformanceRaterType
} from '@/utils/constants'

/** 薪资计税类型枚举（对齐后端 HrmSalaryTaxTypeEnum） */
export const HrmSalaryTaxType = {
  SALARY: 1, // 工资薪金所得税
  REMUNERATION: 2, // 劳务报酬所得税
  NONE: 3 // 不计税
} as const

/** 薪资计税周期类型枚举（对齐后端 HrmSalaryTaxCycleTypeEnum） */
export const HrmSalaryTaxCycleType = {
  DECEMBER_TO_NOVEMBER: 1, // 上年 12 月至本年 11 月
  JANUARY_TO_DECEMBER: 2 // 本年 1 月至 12 月
} as const

/** 薪资计税周期类型选项 */
export const HrmSalaryTaxCycleTypeOptions = [
  {
    label: '上年 12 月至今年 11 月（对应的工资发放方式为次月发上月工资）',
    value: HrmSalaryTaxCycleType.DECEMBER_TO_NOVEMBER
  },
  {
    label: '今年 1 月至 12 月（对应的工资发放方式为当月发当月工资）',
    value: HrmSalaryTaxCycleType.JANUARY_TO_DECEMBER
  }
] as const

/** 薪资对应社保月份类型枚举（对齐后端 HrmSalarySocialSecurityMonthTypeEnum） */
export const HrmSalarySocialSecurityMonthType = {
  PREVIOUS_MONTH: 0, // 上月
  CURRENT_MONTH: 1, // 当月
  NEXT_MONTH: 2 // 次月
} as const

/** 薪资对应社保月份类型选项 */
export const HrmSalarySocialSecurityMonthTypeOptions = [
  { label: '上月', value: HrmSalarySocialSecurityMonthType.PREVIOUS_MONTH },
  { label: '当月', value: HrmSalarySocialSecurityMonthType.CURRENT_MONTH },
  { label: '次月', value: HrmSalarySocialSecurityMonthType.NEXT_MONTH }
] as const

/** 招聘候选人学历枚举（对齐 hrm_recruit_candidate_education 字典） */
export const HrmRecruitCandidateEducation = {
  PRIMARY_SCHOOL: 1, // 小学
  JUNIOR_HIGH_SCHOOL: 2, // 初中
  HIGH_SCHOOL: 3, // 高中
  COLLEGE: 4, // 大专
  BACHELOR: 5, // 本科
  MASTER: 6, // 硕士
  DOCTOR: 7 // 博士
} as const

/** 招聘面试方式枚举（对齐后端字典 hrm_recruit_interview_type） */
export const HrmRecruitInterviewType = {
  ONSITE: 1, // 现场面试
  PHONE: 2, // 电话面试
  VIDEO: 3 // 视频面试
} as const

/** 招聘面试结果枚举（对齐后端 HrmRecruitInterviewResultEnum） */
export const HrmRecruitInterviewResult = {
  UNFINISHED: 1, // 未完成
  PASS: 2, // 通过
  NOT_PASS: 3, // 未通过
  CANCELED: 4 // 取消
} as const

/** 团队工作台年龄区间类型（对齐后端 HrmHomeAgeRangeEnum） */
export const HrmTeamHomeAgeRangeType = {
  UNDER_18: 1, // 17 以下
  AGE_18_TO_25: 2, // 18 至 25
  AGE_26_TO_35: 3, // 26 至 35
  AGE_36_TO_45: 4, // 36 至 45
  AGE_46_TO_55: 5, // 46 至 55
  AGE_56_AND_ABOVE: 6 // 56 以上
} as const

/** 团队工作台司龄区间类型（对齐后端 HrmHomeCompanyAgeRangeEnum） */
export const HrmTeamHomeCompanyAgeRangeType = {
  WITHIN_3_MONTHS: 1, // 3 个月内
  MONTHS_3_TO_6: 2, // 3 至 6 个月
  MONTHS_6_TO_1_YEAR: 3, // 6 个月至 1 年
  YEARS_1_TO_3: 4, // 1 至 3 年
  YEARS_3_TO_5: 5, // 3 至 5 年
  YEARS_5_TO_10: 6, // 5 至 10 年
  YEARS_10_AND_ABOVE: 7 // 10 年以上
} as const

/** 新建员工支持的入职状态 */
export const HRM_EMPLOYEE_CREATE_ENTRY_STATUSES = [
  HrmEmployeeEntryStatus.ACTIVE,
  HrmEmployeeEntryStatus.PENDING_ENTRY
] as const

/** 无试用期的月数 */
export const HRM_EMPLOYEE_NO_PROBATION_MONTHS = 0

/** 员工最高学历枚举（对齐 hrm_employee_education 字典） */
export const HrmEmployeeEducation = {
  PRIMARY_SCHOOL: 1, // 小学
  JUNIOR_HIGH_SCHOOL: 2, // 初中
  TECHNICAL_SECONDARY_SCHOOL: 3, // 中专
  SECONDARY_VOCATIONAL_SCHOOL: 4, // 中职
  TECHNICAL_SCHOOL: 5, // 技校
  HIGH_SCHOOL: 6, // 高中
  COLLEGE: 7, // 大专
  BACHELOR: 8, // 本科
  MASTER: 9, // 硕士
  DOCTOR: 10, // 博士
  POSTDOCTORAL: 11, // 博士后
  OTHER: 12 // 其他
} as const

/** 候选人学历转员工最高学历，避免两套字典同值不同义 */
export const HRM_RECRUIT_CANDIDATE_EMPLOYEE_EDUCATION_MAP: Readonly<Record<number, number>> = {
  [HrmRecruitCandidateEducation.PRIMARY_SCHOOL]: HrmEmployeeEducation.PRIMARY_SCHOOL,
  [HrmRecruitCandidateEducation.JUNIOR_HIGH_SCHOOL]: HrmEmployeeEducation.JUNIOR_HIGH_SCHOOL,
  [HrmRecruitCandidateEducation.HIGH_SCHOOL]: HrmEmployeeEducation.HIGH_SCHOOL,
  [HrmRecruitCandidateEducation.COLLEGE]: HrmEmployeeEducation.COLLEGE,
  [HrmRecruitCandidateEducation.BACHELOR]: HrmEmployeeEducation.BACHELOR,
  [HrmRecruitCandidateEducation.MASTER]: HrmEmployeeEducation.MASTER,
  [HrmRecruitCandidateEducation.DOCTOR]: HrmEmployeeEducation.DOCTOR
}

/** 员工异动类型选项 */
export const HrmEmployeeChangeTypeOptions = [
  { label: '办理转正', value: HrmEmployeeChangeType.REGULAR },
  { label: '调整部门/岗位', value: HrmEmployeeChangeType.TRANSFER },
  { label: '晋升', value: HrmEmployeeChangeType.PROMOTION },
  { label: '降级', value: HrmEmployeeChangeType.DEMOTION },
  { label: '转为全职', value: HrmEmployeeChangeType.FULL_TIME },
  { label: '再入职', value: HrmEmployeeChangeType.REHIRE }
] as const

/** 员工异动原因枚举（对齐后端 HrmEmployeeChangeReasonEnum） */
export const HrmEmployeeChangeReason = {
  ORGANIZATION_ADJUSTMENT: 1, // 组织架构调整
  PERSONAL_APPLICATION: 2, // 个人申请
  WORK_ARRANGEMENT: 3, // 工作安排
  VIOLATION: 4, // 违规违纪
  UNDERPERFORMANCE: 5, // 绩效不达标
  HEALTH_REASON: 6, // 个人身体原因
  UNSUITABLE_POSITION: 7 // 不适应当前岗位
} as const

/** 员工异动原因选项 */
export const HrmEmployeeChangeReasonOptions = [
  { label: '组织架构调整', value: HrmEmployeeChangeReason.ORGANIZATION_ADJUSTMENT },
  { label: '个人申请', value: HrmEmployeeChangeReason.PERSONAL_APPLICATION },
  { label: '工作安排', value: HrmEmployeeChangeReason.WORK_ARRANGEMENT },
  { label: '违规违纪', value: HrmEmployeeChangeReason.VIOLATION },
  { label: '绩效不达标', value: HrmEmployeeChangeReason.UNDERPERFORMANCE },
  { label: '个人身体原因', value: HrmEmployeeChangeReason.HEALTH_REASON },
  { label: '不适应当前岗位', value: HrmEmployeeChangeReason.UNSUITABLE_POSITION }
] as const

/** 工资表员工异动分类（对齐后端 HrmSalaryEmployeeChangeTypeEnum） */
export const HrmSalaryEmployeeChangeType = {
  ALL: 0, // 计薪人数
  ENTRY: 1, // 新入职
  LEAVE: 2, // 离职
  REGULAR: 3, // 转正
  TRANSFER: 4 // 调岗
} as const

/** 定薪调薪原因（对齐后端 HrmSalaryChangeReasonEnum） */
export const HrmSalaryChangeReason = {
  ENTRY_SALARY: 0, // 入职定薪
  ENTRY_CONFIRM: 1, // 入职核定
  REGULAR: 2, // 转正
  PROMOTION: 3, // 晋升
  TRANSFER: 4, // 调动
  MID_YEAR_ADJUSTMENT: 5, // 年中调薪
  ANNUAL_ADJUSTMENT: 6, // 年度调薪
  SPECIAL_ADJUSTMENT: 7, // 特别调薪
  OTHER: 8 // 其他
} as const

/** 批量调薪方式（对齐后端 HrmSalaryBatchAdjustTypeEnum） */
export const HrmSalaryBatchAdjustType = {
  PERCENT: 1, // 按比例
  AMOUNT: 2 // 按金额
} as const

/** 薪资调整记录状态 */
export const HrmSalaryChangeRecordStatus = {
  PENDING: 0, // 待生效
  EFFECTIVE: 1, // 已生效
  CANCELLED: 2 // 已取消
} as const

/** 工资条排序字段类型 */
export const HrmSalarySlipOrderType = {
  SEND_TIME: 1, // 发放时间
  REAL_PAY_SALARY: 2 // 实发工资
} as const

/** 工资条排序方向 */
export const HrmSalarySlipOrder = {
  DESC: 1, // 降序
  ASC: 2 // 升序
} as const

/** 工资条排序选项 */
export const HrmSalarySlipSort = {
  RECENT_SEND: 1, // 按最近发放
  EARLIEST_SEND: 2, // 按最早发放
  REAL_PAY_ASC: 3, // 按实发工资升序
  REAL_PAY_DESC: 4 // 按实发工资降序
} as const

/** 工资条排序选项及其接口参数 */
export const HRM_SALARY_SLIP_SORT_OPTIONS = [
  {
    label: '按最近发放',
    value: HrmSalarySlipSort.RECENT_SEND,
    orderType: HrmSalarySlipOrderType.SEND_TIME,
    order: HrmSalarySlipOrder.DESC
  },
  {
    label: '按最早发放',
    value: HrmSalarySlipSort.EARLIEST_SEND,
    orderType: HrmSalarySlipOrderType.SEND_TIME,
    order: HrmSalarySlipOrder.ASC
  },
  {
    label: '按实发工资升序',
    value: HrmSalarySlipSort.REAL_PAY_ASC,
    orderType: HrmSalarySlipOrderType.REAL_PAY_SALARY,
    order: HrmSalarySlipOrder.ASC
  },
  {
    label: '按实发工资降序',
    value: HrmSalarySlipSort.REAL_PAY_DESC,
    orderType: HrmSalarySlipOrderType.REAL_PAY_SALARY,
    order: HrmSalarySlipOrder.DESC
  }
] as const

/** 预置薪资项编码（对齐后端 HrmSalaryOptionCodeEnum） */
export const HrmSalaryOptionCode = {
  BASIC_SALARY: 10101, // 基本工资
  POST_SALARY: 10102, // 岗位工资
  MEAL_ALLOWANCE: 20104, // 餐补
  OVERTIME_PAY: 180101, // 加班工资
  LATE_DEDUCTION: 190101, // 迟到扣款
  EARLY_DEDUCTION: 190102, // 早退扣款
  ABSENTEEISM_DEDUCTION: 190103, // 旷工扣款
  LEAVE_DEDUCTION: 190104, // 假期扣款
  MISSING_CARD_DEDUCTION: 190105, // 缺卡扣款
  COMPREHENSIVE_DEDUCTION: 190106, // 综合扣款
  ATTENDANCE_DEDUCTION_TOTAL: 200101, // 考勤扣款合计
  PERSONAL_INSURANCE: 100101, // 个人社保
  PERSONAL_PROVIDENT_FUND: 100102, // 个人公积金
  CORPORATE_INSURANCE: 110101, // 公司社保
  CORPORATE_PROVIDENT_FUND: 120101, // 公司公积金
  EXPECTED_PAY: 210101, // 应发工资
  TAXABLE: 220101, // 应税工资
  PERSONAL_TAX: 230101, // 个人所得税
  REAL_PAY: 240101, // 实发工资
  LAST_MONTH_CUMULATIVE_INCOME: 250101, // 累计收入额（截至上月）
  LAST_MONTH_CUMULATIVE_DEDUCT_EXPENSE: 250102, // 累计减除费用（截至上月）
  LAST_MONTH_CUMULATIVE_SPECIAL_DEDUCTION: 250103, // 累计专项扣除（截至上月）
  LAST_MONTH_PREPAID_TAX: 250105, // 累计已预缴税额
  CHILD_EDUCATION_DEDUCTION: 260101, // 累计子女教育
  HOUSE_RENT_DEDUCTION: 260102, // 累计住房租金
  HOUSE_LOAN_DEDUCTION: 260103, // 累计住房贷款利息
  ELDERLY_SUPPORT_DEDUCTION: 260104, // 累计赡养老人
  CONTINUING_EDUCATION_DEDUCTION: 260105, // 累计继续教育
  CURRENT_CUMULATIVE_INCOME: 270101, // 累计收入额
  CURRENT_CUMULATIVE_DEDUCT_EXPENSE: 270102, // 累计减除费用
  CURRENT_CUMULATIVE_SPECIAL_DEDUCTION: 270103, // 累计专项扣除
  CURRENT_CUMULATIVE_ADDITIONAL_DEDUCTION: 270104, // 累计专项附加扣除
  CURRENT_CUMULATIVE_TAXABLE: 270105, // 累计应纳税所得额
  CURRENT_CUMULATIVE_TAX: 270106 // 累计应纳税额
} as const

/** 薪资项类型（对齐后端 HrmSalaryOptionTypeEnum） */
export const HrmSalaryOptionType = {
  MINUS: 0, // 减项
  ADD: 1, // 加项
  CALCULATED: 2 // 计算项
} as const

/** 工资表累计计税展示项 */
export const HrmSalaryCumulativeTaxSummaryOptions = [
  { code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_INCOME, label: '累计收入额' },
  { code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_DEDUCT_EXPENSE, label: '累计减除费用' },
  { code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_SPECIAL_DEDUCTION, label: '累计专项扣除' },
  {
    code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_ADDITIONAL_DEDUCTION,
    label: '累计专项附加扣除'
  },
  { code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_TAXABLE, label: '累计应纳税所得额' },
  { code: HrmSalaryOptionCode.CURRENT_CUMULATIVE_TAX, label: '累计应纳税额' },
  { code: HrmSalaryOptionCode.LAST_MONTH_PREPAID_TAX, label: '上月累计已预缴' },
  { code: HrmSalaryOptionCode.PERSONAL_TAX, label: '本月个人所得税' }
] as const

/** 工资表系统计算项编码 */
export const HRM_SALARY_COMPUTED_OPTION_CODES = new Set<number>([
  HrmSalaryOptionCode.EXPECTED_PAY,
  HrmSalaryOptionCode.TAXABLE,
  HrmSalaryOptionCode.PERSONAL_TAX,
  HrmSalaryOptionCode.REAL_PAY,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_INCOME,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_DEDUCT_EXPENSE,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_SPECIAL_DEDUCTION,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_ADDITIONAL_DEDUCTION,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_TAXABLE,
  HrmSalaryOptionCode.CURRENT_CUMULATIVE_TAX
])

/** 工资条模板明细类型（对齐后端 HrmSalarySlipTemplateOptionTypeEnum） */
export const HrmSalarySlipTemplateOptionType = {
  CATEGORY: 1, // 分类
  ITEM: 2 // 工资项
} as const

/** 员工月度参保状态 */
export const HrmInsuranceEmployeeStatus = {
  STOPPED: 0, // 停止参保
  NORMAL: 1 // 正常参保
} as const

/** 考勤打卡来源（对齐后端 HrmAttendanceClockSourceEnum） */
export const HrmAttendanceClockSource = {
  MOBILE: 1, // 手机端
  MANUAL: 2 // 手工录入
} as const

/** 考勤打卡类型（对齐后端 HrmAttendanceClockTypeEnum） */
export const HrmAttendanceClockType = {
  ON_DUTY: 1, // 上班打卡
  OFF_DUTY: 2 // 下班打卡
} as const

/** 考勤旷工扣款方式（对齐后端 HrmAttendanceAbsenteeismDeductMethodEnum） */
export const HrmAttendanceAbsenteeismDeductMethod = {
  BY_DAY: 1 // 按旷工天数扣款
} as const

/** 考勤缺卡扣款方式（对齐后端 HrmAttendanceMisscardDeductMethodEnum） */
export const HrmAttendanceMisscardDeductMethod = {
  BY_COUNT: 1 // 按缺卡次数扣款
} as const

/** 考勤地点有效打卡半径 */
export const HRM_ATTENDANCE_POINT_RADIUS_OPTIONS = [
  100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 3000
] as const

/** 星期选项 */
export const HRM_WEEK_OPTIONS = [
  { label: '周一', value: 1 },
  { label: '周二', value: 2 },
  { label: '周三', value: 3 },
  { label: '周四', value: 4 },
  { label: '周五', value: 5 },
  { label: '周六', value: 6 },
  { label: '周日', value: 7 }
] as const

/** 员工合同期限选项 */
export const HrmEmployeeContractTermOptions = Array.from({ length: 10 }, (_, index) => ({
  label: `${index + 1} 年`,
  value: index + 1
}))

/** 员工材料附件类型枚举（对齐后端 HrmEmployeeFileTypeEnum） */
export const HrmEmployeeFileType = {
  ID_CARD_ORIGINAL: 11, // 身份证原件照片
  EDUCATION_CERTIFICATE: 12, // 学历证明
  PROFILE_PHOTO: 13, // 个人证件照
  ID_CARD_COPY: 14, // 身份证复印件
  SALARY_BANK_CARD: 15, // 工资银行卡
  SOCIAL_SECURITY_CARD: 16, // 社保卡
  HOUSING_FUND_CARD: 17, // 公积金卡
  AWARD_CERTIFICATE: 18, // 获奖证书
  BASIC_OTHER: 19, // 其他
  LABOR_CONTRACT: 21, // 劳动合同
  ENTRY_RESUME: 22, // 入职简历
  ENTRY_REGISTRATION: 23, // 入职登记表
  ENTRY_MEDICAL_REPORT: 24, // 入职体检单
  PREVIOUS_LEAVE_CERTIFICATE: 25, // 上家公司离职证明
  REGULAR_APPLICATION: 26, // 转正申请表
  ARCHIVE_OTHER: 27, // 其他
  LEAVE_APPROVAL: 31, // 离职审批
  LEAVE_CERTIFICATE: 32, // 离职证明
  LEAVE_OTHER: 33 // 其他
} as const

/** 员工材料附件分组 */
export const HrmEmployeeFileGroups = [
  {
    label: '员工基本资料',
    options: [
      { label: '身份证原件照片', value: HrmEmployeeFileType.ID_CARD_ORIGINAL },
      { label: '学历证明', value: HrmEmployeeFileType.EDUCATION_CERTIFICATE },
      { label: '个人证件照', value: HrmEmployeeFileType.PROFILE_PHOTO },
      { label: '身份证复印件', value: HrmEmployeeFileType.ID_CARD_COPY },
      { label: '工资银行卡', value: HrmEmployeeFileType.SALARY_BANK_CARD },
      { label: '社保卡', value: HrmEmployeeFileType.SOCIAL_SECURITY_CARD },
      { label: '公积金卡', value: HrmEmployeeFileType.HOUSING_FUND_CARD },
      { label: '获奖证书', value: HrmEmployeeFileType.AWARD_CERTIFICATE },
      { label: '其他', value: HrmEmployeeFileType.BASIC_OTHER }
    ]
  },
  {
    label: '员工档案资料',
    options: [
      { label: '劳动合同', value: HrmEmployeeFileType.LABOR_CONTRACT },
      { label: '入职简历', value: HrmEmployeeFileType.ENTRY_RESUME },
      { label: '入职登记表', value: HrmEmployeeFileType.ENTRY_REGISTRATION },
      { label: '入职体检单', value: HrmEmployeeFileType.ENTRY_MEDICAL_REPORT },
      { label: '上家公司离职证明', value: HrmEmployeeFileType.PREVIOUS_LEAVE_CERTIFICATE },
      { label: '转正申请表', value: HrmEmployeeFileType.REGULAR_APPLICATION },
      { label: '其他', value: HrmEmployeeFileType.ARCHIVE_OTHER }
    ]
  },
  {
    label: '员工离职资料',
    options: [
      { label: '离职审批', value: HrmEmployeeFileType.LEAVE_APPROVAL },
      { label: '离职证明', value: HrmEmployeeFileType.LEAVE_CERTIFICATE },
      { label: '其他', value: HrmEmployeeFileType.LEAVE_OTHER }
    ]
  }
] as const

/** 招聘工作性质枚举（对齐 hrm_recruit_job_nature 字典） */
export const HrmRecruitJobNature = {
  FULL_TIME: 1, // 全职
  INTERNSHIP: 2, // 实习
  PART_TIME: 3 // 兼职
} as const

/** 招聘工作经验枚举（对齐 hrm_recruit_work_time 字典） */
export const HrmRecruitWorkTime = {
  UNLIMITED: 1, // 不限
  LESS_THAN_ONE_YEAR: 2, // 1 年以下
  ONE_TO_THREE_YEARS: 3, // 1-3 年
  THREE_TO_FIVE_YEARS: 4, // 3-5 年
  FIVE_TO_TEN_YEARS: 5, // 5-10 年
  MORE_THAN_TEN_YEARS: 6 // 10 年以上
} as const

/** 招聘职位学历要求枚举（对齐 hrm_recruit_post_education 字典） */
export const HrmRecruitPostEducation = {
  UNLIMITED: 1, // 不限
  HIGH_SCHOOL_AND_ABOVE: 2, // 高中及以上
  COLLEGE_AND_ABOVE: 3, // 大专及以上
  BACHELOR_AND_ABOVE: 4, // 本科及以上
  MASTER_AND_ABOVE: 5, // 硕士及以上
  DOCTOR: 6 // 博士
} as const

/** 招聘薪资单位枚举（对齐 hrm_recruit_salary_unit 字典） */
export const HrmRecruitSalaryUnit = {
  MONTH: 1, // 元/月
  YEAR: 2 // 元/年
} as const

/** 招聘紧急程度枚举（对齐 hrm_recruit_emergency_level 字典） */
export const HrmRecruitEmergencyLevel = {
  URGENT: 1, // 紧急
  NORMAL: 2 // 一般
} as const

/** 薪资面议单位值（对齐后端 HrmRecruitPostDO.SALARY_NEGOTIABLE_UNIT_VALUE） */
export const SALARY_NEGOTIABLE_UNIT_VALUE = -1

/** 绩效考核范围类型（对齐后端 HrmPerformancePlanScopeTypeEnum） */
export const HrmPerformancePlanScopeType = {
  EMPLOYEE_DEPT: 1, // 员工部门
  EMPLOYMENT: 2 // 聘用形式
} as const

/** 绩效流程处理人类型选项 */
export const HrmPerformanceHandlerTypeOptions = [
  { label: '上级', value: HrmPerformanceRaterType.SUPERIOR },
  { label: '部门负责人', value: HrmPerformanceRaterType.DEPT_LEADER },
  { label: '指定员工', value: HrmPerformanceRaterType.SPECIFIED }
] as const

/** 绩效评分人类型选项 */
export const HrmPerformanceRaterTypeOptions = [
  ...HrmPerformanceHandlerTypeOptions,
  { label: '被考核人', value: HrmPerformanceRaterType.SELF }
] as const

/** 绩效评分人最大层级 */
export const HRM_PERFORMANCE_RATER_MAX_LEVEL = 10

/** 绩效评分方式（对齐后端 HrmPerformanceReviewScoringTypeEnum） */
export const HrmPerformanceReviewScoringType = {
  QUOTA: 1, // 按指标评分
  TOTAL: 2 // 按总分评分
} as const

/** 绩效评分内容可见范围（对齐后端 HrmPerformanceReviewVisibleContentEnum） */
export const HrmPerformanceReviewVisibleContent = {
  SELF: 1, // 仅自己
  ALL: 2 // 全部评分
} as const

/** 绩效指标类型（对齐后端 HrmPerformanceQuotaTypeEnum） */
export const HrmPerformanceQuotaType = {
  PERFORMANCE: 1, // 业绩指标
  BEHAVIOR: 2 // 行为态度指标
} as const

/** 绩效申诉状态（对齐后端 HrmPerformanceAppealStatusEnum） */
export const HrmPerformanceAppealStatus = {
  NONE: 0, // 无申诉
  PENDING: 1, // 待处理
  PASS: 2, // 已通过
  REJECT: 3, // 已驳回
  CANCEL: 4 // 已取消
} as const

/** 绩效确认结果（对齐后端 HrmPerformanceConfirmationResultEnum） */
export const HrmPerformanceConfirmationResult = {
  REJECT: 0, // 驳回
  PASS: 1 // 通过
} as const
