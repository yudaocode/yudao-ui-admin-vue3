/** HRM 业务类型枚举 */
export const HrmBizType = {
  RECRUIT_POST: 1, // 招聘职位
  RECRUIT_CANDIDATE: 2, // 招聘候选人
  EMPLOYEE: 3, // 员工档案
  PERFORMANCE_ASSESSMENT: 4, // 绩效考核
  PERFORMANCE_PLAN: 5 // 绩效计划
} as const

/** 招聘候选人状态枚举（对齐后端 HrmRecruitCandidateStatusEnum） */
export const HrmRecruitCandidateStatus = {
  NEW: 1, // 新候选人
  PRIMARY_PASS: 2, // 初选通过
  INTERVIEW: 3, // 安排面试
  INTERVIEW_PASS: 4, // 面试通过
  OFFER_SENT: 5, // 已发 Offer
  PENDING_ENTRY: 6, // 待入职
  ELIMINATED: 7, // 已淘汰
  JOINED: 8 // 已入职
} as const

/** 招聘候选人状态取值 */
export type HrmRecruitCandidateStatusValue =
  (typeof HrmRecruitCandidateStatus)[keyof typeof HrmRecruitCandidateStatus]

/** 首页日历事项类型 */
export const HrmHomeCalendarItemType = {
  NOTE: 1, // 备忘
  BIRTHDAY: 2, // 生日
  ENTRY: 3, // 入职
  REGULAR: 4, // 转正
  LEAVE: 5, // 离职
  RECRUIT: 6, // 招聘面试
  ATTENDANCE: 7 // 考勤打卡
} as const

/** 员工入职状态枚举（对齐后端 HrmEmployeeEntryStatusEnum） */
export const HrmEmployeeEntryStatus = {
  ACTIVE: 1, // 在职
  PENDING_ENTRY: 2, // 待入职
  PENDING_LEAVE: 3, // 待离职
  LEFT: 4 // 离职
} as const

/** 员工状态枚举（对齐后端 HrmEmployeeStatusEnum） */
export const HrmEmployeeStatus = {
  REGULAR: 1, // 正式
  PROBATION: 2, // 试用
  INTERN: 3, // 实习
  PART_TIME: 4, // 兼职
  LABOR: 5, // 劳务
  CONSULTANT: 6, // 顾问
  REHIRE: 7, // 返聘
  OUTSOURCE: 8 // 外包
} as const

/** 非正式员工支持的员工状态 */
export const HRM_EMPLOYEE_NON_FORMAL_STATUSES = [
  HrmEmployeeStatus.INTERN,
  HrmEmployeeStatus.PART_TIME,
  HrmEmployeeStatus.LABOR,
  HrmEmployeeStatus.CONSULTANT,
  HrmEmployeeStatus.REHIRE,
  HrmEmployeeStatus.OUTSOURCE
] as const

/** 员工聘用形式枚举（对齐后端 HrmEmployeeTypeEnum） */
export const HrmEmployeeType = {
  FORMAL: 1, // 正式
  INFORMAL: 2 // 非正式
} as const

/** 员工状态页签枚举（对齐后端 HrmEmployeeStatusTabEnum） */
export const HrmEmployeeStatusTab = {
  ACTIVE: 11, // 在职
  FULL_TIME: 12, // 全职
  PENDING_ENTRY: 13, // 待入职
  PENDING_LEAVE: 14, // 待离职
  LEFT: 15 // 已离职
} as const

/** 员工首页待办筛选类型（对齐后端 HrmEmployeeTodoTypeEnum） */
export const HrmEmployeeTodoType = {
  PENDING_LEAVE: 2, // 待离职
  CONTRACT_EXPIRE: 3, // 合同到期
  REGULAR: 4, // 待转正
  PENDING_ENTRY: 5, // 待入职
  BIRTHDAY: 6 // 生日
} as const

/** 员工首页人事概况筛选类型（对齐后端 HrmEmployeeSurveyTypeEnum） */
export const HrmEmployeeSurveyType = {
  ENTRY: 1, // 入职
  LEAVE: 2, // 离职
  REGULAR: 3, // 转正
  TRANSFER: 4, // 调岗
  PENDING_ENTRY: 5, // 待入职
  PENDING_LEAVE: 6 // 待离职
} as const

/** 员工首页人事概况筛选类型取值 */
export type HrmEmployeeSurveyTypeValue =
  (typeof HrmEmployeeSurveyType)[keyof typeof HrmEmployeeSurveyType]

/** 员工异动类型枚举（对齐后端 HrmEmployeeChangeTypeEnum） */
export const HrmEmployeeChangeType = {
  REGULAR: 4, // 转正
  TRANSFER: 5, // 调岗
  PROMOTION: 6, // 晋升
  DEMOTION: 7, // 降级
  FULL_TIME: 8, // 转为全职
  REHIRE: 9 // 再入职
} as const

/** 员工离职类型枚举（对齐后端 HrmEmployeeQuitTypeEnum） */
export const HrmEmployeeQuitType = {
  VOLUNTARY: 1, // 主动离职
  INVOLUNTARY: 2, // 被动离职
  RETIREMENT: 3 // 退休
} as const

/** 员工离职类型选项 */
export const HrmEmployeeQuitTypeOptions = [
  { label: '主动离职', value: HrmEmployeeQuitType.VOLUNTARY },
  { label: '被动离职', value: HrmEmployeeQuitType.INVOLUNTARY },
  { label: '退休', value: HrmEmployeeQuitType.RETIREMENT }
] as const

/** 员工离职原因枚举（对齐后端 HrmEmployeeQuitReasonEnum） */
export const HrmEmployeeQuitReason = {
  FAMILY: 1, // 家庭原因
  HEALTH: 2, // 身体原因
  SALARY: 3, // 薪资原因
  INCONVENIENT_TRAFFIC: 4, // 交通不便
  WORK_PRESSURE: 5, // 工作压力
  MANAGEMENT_ISSUE: 6, // 管理问题
  NO_PROMOTION_OPPORTUNITY: 7, // 无晋升机会
  CAREER_PLANNING: 8, // 职业规划
  GIVE_UP_RENEWAL: 9, // 合同到期放弃续签
  OTHER_PERSONAL_REASON: 10, // 其他个人原因
  TRIAL_PERIOD_DISMISSAL: 11, // 试用期内辞退
  VIOLATION: 12, // 违反公司条例
  LAYOFF: 13, // 组织调整/裁员
  UNDERPERFORMANCE: 14, // 绩效不达标辞退
  CONTRACT_NOT_RENEWED: 15, // 合同到期不续签
  OTHER_INVOLUNTARY_REASON: 16 // 其他原因
} as const

/** 员工离职原因选项 */
export const HrmEmployeeQuitReasonOptions = [
  {
    label: '家庭原因',
    value: HrmEmployeeQuitReason.FAMILY,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '身体原因',
    value: HrmEmployeeQuitReason.HEALTH,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '薪资原因',
    value: HrmEmployeeQuitReason.SALARY,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '交通不便',
    value: HrmEmployeeQuitReason.INCONVENIENT_TRAFFIC,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '工作压力',
    value: HrmEmployeeQuitReason.WORK_PRESSURE,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '管理问题',
    value: HrmEmployeeQuitReason.MANAGEMENT_ISSUE,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '无晋升机会',
    value: HrmEmployeeQuitReason.NO_PROMOTION_OPPORTUNITY,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '职业规划',
    value: HrmEmployeeQuitReason.CAREER_PLANNING,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '合同到期放弃续签',
    value: HrmEmployeeQuitReason.GIVE_UP_RENEWAL,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '其他个人原因',
    value: HrmEmployeeQuitReason.OTHER_PERSONAL_REASON,
    quitType: HrmEmployeeQuitType.VOLUNTARY
  },
  {
    label: '试用期内辞退',
    value: HrmEmployeeQuitReason.TRIAL_PERIOD_DISMISSAL,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  },
  {
    label: '违反公司条例',
    value: HrmEmployeeQuitReason.VIOLATION,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  },
  {
    label: '组织调整/裁员',
    value: HrmEmployeeQuitReason.LAYOFF,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  },
  {
    label: '绩效不达标辞退',
    value: HrmEmployeeQuitReason.UNDERPERFORMANCE,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  },
  {
    label: '合同到期不续签',
    value: HrmEmployeeQuitReason.CONTRACT_NOT_RENEWED,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  },
  {
    label: '其他原因',
    value: HrmEmployeeQuitReason.OTHER_INVOLUNTARY_REASON,
    quitType: HrmEmployeeQuitType.INVOLUNTARY
  }
] as const

/** 工资表状态（对齐后端 HrmSalaryConstants） */
export const HrmSalaryMonthStatus = {
  UNCOMPUTED: 5, // 未核算
  HISTORY: 10, // 已归档
  COMPUTED: 11 // 已核算
} as const

/** 薪资调整记录类型 */
export const HrmSalaryRecordType = {
  FIXED: 1, // 定薪
  CHANGE: 2 // 调薪
} as const

/** 薪资项分类编码 */
export const HrmSalaryOptionCategoryCode = {
  ROOT: 0, // 根分类
  BASIC_SALARY: 10 // 基本工资
} as const

/** 绩效计划状态（对齐后端 HrmPerformancePlanStatusEnum） */
export const HrmPerformancePlanStatus = {
  DRAFT: 1, // 草稿
  NOT_STARTED: 2, // 未开始
  RUNNING: 3, // 进行中
  ARCHIVED: 4, // 已归档
  TERMINATED: 5 // 已终止
} as const

/** 绩效申诉超期处理动作（对齐后端 HrmPerformanceAppealTimeoutActionEnum） */
export const HrmPerformanceAppealTimeoutAction = {
  REJECT: 1, // 自动拒绝
  APPROVE: 2 // 自动通过
} as const

/** 月度社保表状态 */
export const HrmInsuranceMonthStatus = {
  UNARCHIVED: 0, // 未归档
  ARCHIVED: 1 // 已归档
} as const

/** 社保方案类型 */
export const HrmInsuranceSchemeType = {
  PROPORTION: 1, // 比例
  AMOUNT: 2 // 固定金额
} as const

/** 社保项目类型 */
export const HrmInsuranceProjectType = {
  ENDOWMENT: 1, // 养老保险
  MEDICAL: 2, // 医疗保险
  UNEMPLOYMENT: 3, // 失业保险
  EMPLOYMENT_INJURY: 4, // 工伤保险
  MATERNITY: 5, // 生育保险
  SUPPLEMENTARY_MEDICAL: 6, // 补充大病医疗
  SUPPLEMENTARY_ENDOWMENT: 7, // 补充养老
  DISABILITY: 8, // 残保金
  CUSTOM_SOCIAL_SECURITY: 9, // 社保自定义
  PROVIDENT_FUND: 10, // 公积金
  CUSTOM_PROVIDENT_FUND: 11 // 公积金自定义
} as const

/** 考勤节假日类型（对齐后端 HrmAttendanceHolidayTypeEnum） */
export const HrmAttendanceHolidayType = {
  WORK: 1, // 上班
  REST: 2 // 休息
} as const

/** 考勤迟到早退扣款方式（对齐后端 HrmAttendanceLateEarlyDeductMethodEnum） */
export const HrmAttendanceLateEarlyDeductMethod = {
  FIXED_MONTH: 1, // 每月固定扣款
  BY_MINUTE: 2, // 按分钟扣款
  BY_COUNT: 3 // 按次数扣款
} as const

/** 员工证件类型枚举（对齐后端 HrmEmployeeIdTypeEnum） */
export const HrmEmployeeIdType = {
  ID_CARD: 1, // 身份证
  HONG_KONG_MACAO_PASS: 2, // 港澳通行证
  TAIWAN_PASS: 3, // 台湾通行证
  PASSPORT: 4, // 护照
  OTHER: 5 // 其他
} as const

/** 员工证件类型选项 */
export const HrmEmployeeIdTypeOptions = [
  { label: '身份证', value: HrmEmployeeIdType.ID_CARD },
  { label: '港澳通行证', value: HrmEmployeeIdType.HONG_KONG_MACAO_PASS },
  { label: '台湾通行证', value: HrmEmployeeIdType.TAIWAN_PASS },
  { label: '护照', value: HrmEmployeeIdType.PASSPORT },
  { label: '其他', value: HrmEmployeeIdType.OTHER }
] as const

/** 员工教育经历教学方式枚举 */
export const HrmEmployeeTeachingMethod = {
  FULL_TIME: 1, // 全日制
  ADULT_EDUCATION: 2, // 成人教育
  DISTANCE_EDUCATION: 3, // 远程教育
  SELF_STUDY_EXAMINATION: 4, // 自学考试
  OTHER: 5 // 其他
} as const

/** 员工教育经历教学方式选项 */
export const HrmEmployeeTeachingMethodOptions = [
  { label: '全日制', value: HrmEmployeeTeachingMethod.FULL_TIME },
  { label: '成人教育', value: HrmEmployeeTeachingMethod.ADULT_EDUCATION },
  { label: '远程教育', value: HrmEmployeeTeachingMethod.DISTANCE_EDUCATION },
  { label: '自学考试', value: HrmEmployeeTeachingMethod.SELF_STUDY_EXAMINATION },
  { label: '其他', value: HrmEmployeeTeachingMethod.OTHER }
] as const

/** 员工合同类型枚举 */
export const HrmEmployeeContractType = {
  FIXED_TERM_LABOR_CONTRACT: 1, // 固定期限劳动合同
  NON_FIXED_TERM_LABOR_CONTRACT: 2, // 无固定期限劳动合同
  WORK_TASK_LABOR_CONTRACT: 3, // 以完成一定工作任务为期限的劳动合同
  INTERNSHIP_AGREEMENT: 4, // 实习协议
  LABOR_SERVICE_CONTRACT: 5, // 劳务合同
  REEMPLOYMENT_AGREEMENT: 6, // 返聘协议
  LABOR_DISPATCH_CONTRACT: 7, // 劳务派遣合同
  SECONDMENT_CONTRACT: 8, // 借调合同
  OTHER: 9 // 其他
} as const

/** 员工合同类型选项 */
export const HrmEmployeeContractTypeOptions = [
  { label: '固定期限劳动合同', value: HrmEmployeeContractType.FIXED_TERM_LABOR_CONTRACT },
  { label: '无固定期限劳动合同', value: HrmEmployeeContractType.NON_FIXED_TERM_LABOR_CONTRACT },
  {
    label: '以完成一定工作任务为期限的劳动合同',
    value: HrmEmployeeContractType.WORK_TASK_LABOR_CONTRACT
  },
  { label: '实习协议', value: HrmEmployeeContractType.INTERNSHIP_AGREEMENT },
  { label: '劳务合同', value: HrmEmployeeContractType.LABOR_SERVICE_CONTRACT },
  { label: '返聘协议', value: HrmEmployeeContractType.REEMPLOYMENT_AGREEMENT },
  { label: '劳务派遣合同', value: HrmEmployeeContractType.LABOR_DISPATCH_CONTRACT },
  { label: '借调合同', value: HrmEmployeeContractType.SECONDMENT_CONTRACT },
  { label: '其他', value: HrmEmployeeContractType.OTHER }
] as const

/** 员工合同状态枚举 */
export const HrmEmployeeContractStatus = {
  NOT_PERFORMED: 0, // 未执行
  IN_PROGRESS: 1, // 执行中
  EXPIRED: 2 // 已到期
} as const

/** 员工合同状态选项 */
export const HrmEmployeeContractStatusOptions = [
  { label: '未执行', value: HrmEmployeeContractStatus.NOT_PERFORMED },
  { label: '执行中', value: HrmEmployeeContractStatus.IN_PROGRESS },
  { label: '已到期', value: HrmEmployeeContractStatus.EXPIRED }
] as const

/** 招聘职位状态枚举（对齐后端 HrmRecruitPostStatusEnum） */
export const HrmRecruitPostStatus = {
  STOPPED: 0, // 停止招聘
  RECRUITING: 1 // 招聘中
} as const

/** 招聘职位状态取值 */
export type HrmRecruitPostStatusValue =
  (typeof HrmRecruitPostStatus)[keyof typeof HrmRecruitPostStatus]

/** 薪资面议值（对齐后端 HrmRecruitPostDO.SALARY_NEGOTIABLE_VALUE） */
export const SALARY_NEGOTIABLE_VALUE = -1

/** 年龄不限值（对齐后端 HrmRecruitPostDO.AGE_UNLIMITED_VALUE） */
export const AGE_UNLIMITED_VALUE = -1

/** 绩效考核周期类型（对齐后端 HrmPerformanceCycleTypeEnum） */
export const HrmPerformanceCycleType = {
  MONTH: 1, // 月度
  QUARTER: 2, // 季度
  FIRST_HALF_YEAR: 3, // 上半年
  SECOND_HALF_YEAR: 4, // 下半年
  YEAR: 5, // 全年
  OTHER: 6 // 其他
} as const

/** 绩效考核周期类型选项 */
export const HrmPerformanceCycleTypeOptions = [
  { label: '月度', value: HrmPerformanceCycleType.MONTH },
  { label: '季度', value: HrmPerformanceCycleType.QUARTER },
  { label: '上半年', value: HrmPerformanceCycleType.FIRST_HALF_YEAR },
  { label: '下半年', value: HrmPerformanceCycleType.SECOND_HALF_YEAR },
  { label: '全年', value: HrmPerformanceCycleType.YEAR },
  { label: '其他', value: HrmPerformanceCycleType.OTHER }
] as const

/** 绩效指标制定类型（对齐后端 HrmPerformanceQuotaSettingTypeEnum） */
export const HrmPerformanceQuotaSettingType = {
  SYSTEM: 1, // 系统制定
  EMPLOYEE: 2 // 员工制定
} as const

/** 绩效总分计算方式（对齐后端 HrmPerformanceScoreCalculationEnum） */
export const HrmPerformanceScoreCalculation = {
  WEIGHTED: 1 // 加权计算
} as const

/** 绩效评分上限类型（对齐后端 HrmPerformanceUpperLimitTypeEnum） */
export const HrmPerformanceUpperLimitType = {
  UNIFIED: 1 // 统一上限
} as const

/** 绩效评分人类型（对齐后端 HrmPerformanceRaterTypeEnum） */
export const HrmPerformanceRaterType = {
  SUPERIOR: 1, // 上级
  DEPT_LEADER: 2, // 部门负责人
  SPECIFIED: 3, // 指定员工
  SELF: 4 // 被考核人
} as const

/** 绩效指标评分类型 */
export const HrmPerformanceQuotaScoreType = {
  DIRECT_INPUT: 1, // 直接输入
  COMPLETION_RATE: 2 // 完成率
} as const

/** 员工绩效考核阶段状态（对齐后端 HrmPerformanceAssessmentStageStatusEnum） */
export const HrmPerformanceAssessmentStageStatus = {
  NOT_PROCESSED: 0, // 未处理
  PROCESSED: 1, // 已处理
  PENDING: 2, // 待处理
  REJECTED: 3, // 已驳回
  PROCESSING: 4, // 处理中
  APPEALED: 5 // 已申诉
} as const

/** 绩效业务阶段类型（对齐后端 HrmPerformanceStageTypeEnum） */
export const HrmPerformanceStageType = {
  NOT_STARTED: 0, // 未开始
  FILL_QUOTA: 1, // 员工填写
  TARGET_CONFIRM: 2, // 目标确认
  SELF_SCORE: 3, // 自评
  OTHER_SCORE: 4, // 他人评分
  RESULT_AUDIT: 5, // 结果审核
  RESULT_CONFIRM: 6, // 结果确认
  APPEAL_CONFIRM: 7, // 申诉确认
  ARCHIVED: 8, // 归档
  EXECUTING: 9, // 执行中
  END: 10 // 结束
} as const
