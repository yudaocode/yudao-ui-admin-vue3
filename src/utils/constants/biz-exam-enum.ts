/** 枚举选项：用于下拉框、标签展示 */
export interface ExamEnumOption {
  label: string // 名称
  value: number | string // 值
  type?: 'primary' | 'success' | 'info' | 'warning' | 'danger' // 标签颜色
}

/** 分类类型枚举 */
export const ExamCategoryTypeEnum = {
  BANK: 1, // 题库分类
  PAPER: 2, // 试卷分类
  EXAM: 3, // 考试分类
  KNOWLEDGE: 4 // 知识点
} as const

/** 试题类型枚举 */
export const ExamQuestionTypeEnum = {
  SINGLE: 1, // 单选题
  MULTIPLE: 2, // 多选题
  JUDGE: 3, // 判断题
  BLANK: 4, // 填空题
  ESSAY: 5 // 简答题
} as const

/** 试题难度枚举 */
export const ExamQuestionDifficultyEnum = {
  EASY: 1, // 简单
  MEDIUM: 2, // 中等
  HARD: 3 // 困难
} as const

/** 判断题作答枚举 */
export const ExamJudgeAnswerEnum = {
  TRUE: 'TRUE', // 正确
  FALSE: 'FALSE' // 错误
} as const

export const ExamJudgeAnswerOptions = [
  { label: '正确', value: ExamJudgeAnswerEnum.TRUE },
  { label: '错误', value: ExamJudgeAnswerEnum.FALSE }
] // 判断题作答选项

/** 多选题漏选得分方式枚举 */
export const ExamPartialScoreModeEnum = {
  NONE: 0, // 不得分
  HALF: 1, // 得一半分
  RATIO: 2 // 按比例得分
} as const

export const ExamPartialScoreModeOptions = [
  { label: '漏选不得分', value: ExamPartialScoreModeEnum.NONE },
  { label: '漏选得一半分', value: ExamPartialScoreModeEnum.HALF },
  { label: '漏选按比例得分', value: ExamPartialScoreModeEnum.RATIO }
] // 多选题漏选得分方式选项

/** 组卷模式枚举 */
export const ExamPaperModeEnum = {
  FIXED: 1, // 固定
  RANDOM: 2, // 随机
  MIXED: 3 // 混合
} as const

/** 试卷状态枚举 */
export const ExamPaperStatusEnum = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  DISABLED: 2 // 已停用
} as const

/** 考试展示状态枚举 */
export const ExamExaminationDisplayStatusEnum = {
  DRAFT: 1, // 草稿
  NOT_STARTED: 2, // 未开始
  ONGOING: 3, // 进行中
  ENDED: 4, // 已结束
  ARCHIVED: 5 // 已归档
} as const

/** 多次考试取分策略枚举 */
export const ExamScoreStrategyEnum = {
  HIGHEST: 1, // 最高分
  LAST: 2, // 末次分
  FIRST: 3 // 首次分
} as const

export const ExamScoreStrategyOptions = [
  { label: '取最高分', value: ExamScoreStrategyEnum.HIGHEST },
  { label: '取末次分', value: ExamScoreStrategyEnum.LAST },
  { label: '取首次分', value: ExamScoreStrategyEnum.FIRST }
] // 多次考试取分策略选项

/** 参考范围类型枚举 */
export const ExamScopeTypeEnum = {
  ALL: 1, // 全员
  DEPT: 2, // 指定部门
  USER: 3 // 指定人员
} as const

export const ExamScopeTypeOptions = [
  { label: '全员', value: ExamScopeTypeEnum.ALL },
  { label: '指定部门', value: ExamScopeTypeEnum.DEPT },
  { label: '指定人员', value: ExamScopeTypeEnum.USER }
] // 参考范围类型选项

/** 成绩公布策略枚举 */
export const ExamScoreVisibleTypeEnum = {
  IMMEDIATE: 1, // 出分即显
  AFTER_EXAM: 2, // 考试结束后
  MANUAL: 3 // 手动公布
} as const

export const ExamScoreVisibleTypeOptions = [
  { label: '出分后立即公布', value: ExamScoreVisibleTypeEnum.IMMEDIATE },
  { label: '考试结束后公布', value: ExamScoreVisibleTypeEnum.AFTER_EXAM },
  { label: '手动公布', value: ExamScoreVisibleTypeEnum.MANUAL }
] // 成绩公布策略选项

/** 答案可见策略枚举 */
export const ExamStandardAnswerVisibleTypeEnum = {
  NEVER: 0, // 不可见
  AFTER_SCORE: 1, // 出分后可见
  AFTER_EXAM: 2 // 考试结束后可见
} as const

export const ExamStandardAnswerVisibleTypeOptions = [
  { label: '不可见', value: ExamStandardAnswerVisibleTypeEnum.NEVER },
  { label: '出分后可见', value: ExamStandardAnswerVisibleTypeEnum.AFTER_SCORE },
  { label: '考试结束后可见', value: ExamStandardAnswerVisibleTypeEnum.AFTER_EXAM }
] // 答案可见策略选项

/** 考前体检结果级别枚举 */
export const ExamPrePublishCheckLevelEnum = {
  PASS: 1, // 通过
  WARN: 2, // 提醒，不阻断发布
  ERROR: 3 // 阻断，处理后才能发布
} as const

/** 考生名单状态枚举 */
export const ExamCandidateStatusEnum = {
  NORMAL: 0, // 正常
  REMOVED: 1 // 已移出
} as const

export const ExamCandidateStatusOptions: ExamEnumOption[] = [
  { label: '正常', value: ExamCandidateStatusEnum.NORMAL, type: 'success' },
  { label: '已移出', value: ExamCandidateStatusEnum.REMOVED, type: 'info' }
] // 考生名单状态选项

/** 考核结果枚举 */
export const ExamPassStatusEnum = {
  PENDING: 0, // 待出分
  PASSED: 1, // 及格
  FAILED: 2, // 不及格
  VIOLATION: 3 // 违纪
} as const

/** 答卷状态枚举 */
export const ExamAnswerStatusEnum = {
  ANSWERING: 1, // 答题中
  MARKING: 3, // 待阅卷
  FINISHED: 4, // 已完成
  INVALID: 5 // 已作废
} as const

/** 阅卷状态枚举 */
export const ExamAnswerMarkStatusEnum = {
  NONE: 0, // 无需人工
  PENDING: 1, // 待阅卷
  FINISHED: 2 // 已完成
} as const

/** 试题阅卷状态枚举 */
export const ExamQuestionMarkStatusEnum = {
  AUTO: 0, // 自动判分
  PENDING: 1, // 待人工
  MANUAL: 2 // 已人工
} as const

/** 阅卷流水类型枚举 */
export const ExamMarkActionTypeEnum = {
  ADJUST: 2, // 人工调分
  CORRECT: 3, // 勘误批量重判
  RETURN_REMARK: 4 // 退回重阅
} as const

/** 领卷范围枚举 */
export const ExamMarkClaimScopeEnum = {
  MINE: 1, // 我领取的
  UNCLAIMED: 2 // 未领取
} as const

export const ExamMarkClaimScopeOptions = [
  { label: '我领取的', value: ExamMarkClaimScopeEnum.MINE },
  { label: '未领取', value: ExamMarkClaimScopeEnum.UNCLAIMED }
] // 领卷范围选项

/** 判分结果枚举 */
export const ExamAnswerResultEnum = {
  NONE: 0, // 未判
  RIGHT: 1, // 正确
  PARTIAL: 2, // 部分正确
  WRONG: 3 // 错误
} as const

export const ExamCorrectionFullScoreOptions = [
  { label: '修正答案', value: false },
  { label: '全员满分', value: true }
] // 试题勘误方式选项

export const ExamBankPracticeEnabledOptions = [
  { label: '已开放', value: true },
  { label: '未开放', value: false }
] // 题库是否开放刷题选项

/** 题库刷题开放范围枚举 */
export const ExamBankPracticeScopeEnum = {
  ALL: 1, // 全部人员
  DEPT: 2, // 指定部门
  USER: 3, // 指定人员
  DEPT_AND_USER: 4 // 指定部门和人员，只用于回显同时配置两者的题库
} as const

export const ExamBankPracticeScopeOptions = [
  { label: '全部人员', value: ExamBankPracticeScopeEnum.ALL },
  { label: '指定部门', value: ExamBankPracticeScopeEnum.DEPT },
  { label: '指定人员', value: ExamBankPracticeScopeEnum.USER },
  { label: '指定部门和人员', value: ExamBankPracticeScopeEnum.DEPT_AND_USER }
] // 题库刷题开放范围选项

export const ExamPaperPrintWithAnswerOptions = [
  { label: '考生空白卷', value: false },
  { label: '含答案解析卷', value: true }
] // 试卷打印版本选项

export const ExamEssayKeywordAutoScoreOptions = [
  { label: '人工阅卷', value: false },
  { label: '按关键词自动判分', value: true }
] // 简答题阅卷方式选项

export const ExamCandidateAttemptedOptions = [
  { label: '已开考', value: true },
  { label: '未开考', value: false }
] // 考生是否开考选项

export const ExamMonitorOnlineOptions = [
  { label: '在线', value: true },
  { label: '离线', value: false }
] // 在考监控连接状态选项

export const ExamUserQuestionWrongOptions = [
  { label: '错题本', value: true },
  { label: '我的收藏', value: false }
] // 个人题本类型选项

/** 考试事件类型枚举 */
export const ExamEventTypeEnum = {
  SWITCH_SCREEN: 1, // 切屏
  WARN: 11, // 监考警告
  EXTEND: 12, // 监考补时
  FORCE_SUBMIT: 13, // 监考强收
  VIOLATION: 14 // 违纪作废
} as const

export const ExamCheatEventTypeOptions = [
  { label: '切屏', value: ExamEventTypeEnum.SWITCH_SCREEN },
  { label: '监考警告', value: ExamEventTypeEnum.WARN },
  { label: '违纪作废', value: ExamEventTypeEnum.VIOLATION }
] // 作弊与违纪的事件类型选项

/** 考试中心考试状态枚举 */
export const ExamPortalExamStatusEnum = {
  ANSWERING: 1, // 进行中
  NOT_STARTED: 2, // 未开始
  ENDED: 3, // 已结束
  WAIT_SCORE: 4, // 待出分
  READY: 5, // 待考
  RETAKE: 6, // 可补考
  FINISHED: 7 // 已完成
} as const

/** 考场操作结果枚举 */
export const ExamPortalAnswerResultEnum = {
  OK: 0, // 成功
  KICKED: 1, // 已在其它设备进入
  SUBMITTED: 2 // 已交卷
} as const

/** 刷题模式枚举 */
export const ExamPracticeModeEnum = {
  ORDER: 1, // 顺序练习
  RANDOM: 2, // 随机练习
  WRONG: 3, // 错题重练
  UNPRACTICED: 4, // 未练专项
  FAVORITE: 5, // 收藏专项
  RECITE: 6 // 背题模式，只看题与答案，不作答
} as const

export const ExamPracticeModeOptions = [
  { label: '顺序练习', value: ExamPracticeModeEnum.ORDER },
  { label: '随机练习', value: ExamPracticeModeEnum.RANDOM },
  { label: '错题重练', value: ExamPracticeModeEnum.WRONG },
  { label: '未练专项', value: ExamPracticeModeEnum.UNPRACTICED },
  { label: '收藏专项', value: ExamPracticeModeEnum.FAVORITE },
  { label: '背题模式', value: ExamPracticeModeEnum.RECITE }
] // 刷题模式选项

/** 收藏业务类型枚举 */
export const ExamFavoriteBizTypeEnum = {
  EXAM: 1, // 考试
  BANK: 2 // 题库
} as const

export const ExamPortalExamSortOptions = [
  { label: '按截止时间', value: false },
  { label: '按热度', value: true }
] // 我的考试排序选项

export const ExamPortalPracticeSortOptions = [
  { label: '默认排序', value: false },
  { label: '按热度', value: true }
] // 我的练习排序选项

/** 证书底图枚举 */
export const ExamCertificateBackgroundEnum = {
  CLASSIC: 'background-1', // 经典蓝金荣誉
  ENTERPRISE: 'background-2', // 企业红金结业
  TECHNOLOGY: 'background-3' // 极简科技认证
} as const

export const ExamCertificateBackgroundOptions = [
  { label: '经典蓝金荣誉', value: ExamCertificateBackgroundEnum.CLASSIC },
  { label: '企业红金结业', value: ExamCertificateBackgroundEnum.ENTERPRISE },
  { label: '极简科技认证', value: ExamCertificateBackgroundEnum.TECHNOLOGY }
] // 证书底图选项

/** 证书模板预览使用的示例文字 */
export const ExamCertificateExampleTexts: Record<string, string> = {
  userName: '王小明',
  examName: '年度安全生产考核',
  score: '成绩：92 分',
  certificateNo: '证书编号：SAFE20261224000001',
  issueDate: '颁发日期：2026-12-24',
  organizationName: '芋道科技'
}

/** 证书状态枚举 */
export const ExamCertificateStatusEnum = {
  VALID: 1, // 生效
  REVOKED: 2 // 已吊销
} as const

/** 查询枚举名称 */
export const getExamEnumLabel = (options: ExamEnumOption[], value?: number | string) => {
  return options.find((option) => option.value === value)?.label ?? ''
}
