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

export const ExamCategoryTypeOptions = [
  { label: '题库分类', value: ExamCategoryTypeEnum.BANK },
  { label: '试卷分类', value: ExamCategoryTypeEnum.PAPER },
  { label: '考试分类', value: ExamCategoryTypeEnum.EXAM },
  { label: '知识点', value: ExamCategoryTypeEnum.KNOWLEDGE }
] // 分类类型选项

/** 试题类型枚举 */
export const ExamQuestionTypeEnum = {
  SINGLE: 1, // 单选题
  MULTIPLE: 2, // 多选题
  JUDGE: 3, // 判断题
  BLANK: 4, // 填空题
  ESSAY: 5 // 简答题
} as const

export const ExamQuestionTypeOptions: ExamEnumOption[] = [
  { label: '单选题', value: ExamQuestionTypeEnum.SINGLE, type: 'primary' },
  { label: '多选题', value: ExamQuestionTypeEnum.MULTIPLE, type: 'success' },
  { label: '判断题', value: ExamQuestionTypeEnum.JUDGE, type: 'warning' },
  { label: '填空题', value: ExamQuestionTypeEnum.BLANK, type: 'info' },
  { label: '简答题', value: ExamQuestionTypeEnum.ESSAY, type: 'danger' }
] // 试题类型选项

/** 判断题作答枚举 */
export const ExamJudgeAnswerEnum = {
  TRUE: 'TRUE', // 正确
  FALSE: 'FALSE' // 错误
} as const

export const ExamJudgeAnswerOptions = [
  { label: '正确', value: ExamJudgeAnswerEnum.TRUE },
  { label: '错误', value: ExamJudgeAnswerEnum.FALSE }
] // 判断题作答选项

export const ExamQuestionDifficultyOptions: ExamEnumOption[] = [
  { label: '简单', value: 1, type: 'success' },
  { label: '中等', value: 2, type: 'warning' },
  { label: '困难', value: 3, type: 'danger' }
] // 试题难度选项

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

export const ExamPaperModeOptions: ExamEnumOption[] = [
  { label: '固定卷', value: ExamPaperModeEnum.FIXED, type: 'primary' },
  { label: '随机卷', value: ExamPaperModeEnum.RANDOM, type: 'warning' },
  { label: '混合卷', value: ExamPaperModeEnum.MIXED, type: 'success' }
] // 组卷模式选项

/** 试卷状态枚举 */
export const ExamPaperStatusEnum = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  DISABLED: 2 // 已停用
} as const

export const ExamPaperStatusOptions: ExamEnumOption[] = [
  { label: '草稿', value: ExamPaperStatusEnum.DRAFT, type: 'info' },
  { label: '已发布', value: ExamPaperStatusEnum.PUBLISHED, type: 'success' },
  { label: '已停用', value: ExamPaperStatusEnum.DISABLED, type: 'danger' }
] // 试卷状态选项

/** 考试展示状态枚举 */
export const ExamDisplayStatusEnum = {
  DRAFT: 1, // 草稿
  NOT_STARTED: 2, // 未开始
  ONGOING: 3, // 进行中
  ENDED: 4, // 已结束
  ARCHIVED: 5 // 已归档
} as const

export const ExamDisplayStatusOptions: ExamEnumOption[] = [
  { label: '草稿', value: ExamDisplayStatusEnum.DRAFT, type: 'info' },
  { label: '未开始', value: ExamDisplayStatusEnum.NOT_STARTED, type: 'warning' },
  { label: '进行中', value: ExamDisplayStatusEnum.ONGOING, type: 'success' },
  { label: '已结束', value: ExamDisplayStatusEnum.ENDED, type: 'primary' },
  { label: '已归档', value: ExamDisplayStatusEnum.ARCHIVED, type: 'info' }
] // 考试展示状态选项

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

export const ExamPassStatusOptions: ExamEnumOption[] = [
  { label: '待出分', value: ExamPassStatusEnum.PENDING, type: 'info' },
  { label: '及格', value: ExamPassStatusEnum.PASSED, type: 'success' },
  { label: '不及格', value: ExamPassStatusEnum.FAILED, type: 'danger' },
  { label: '违纪', value: ExamPassStatusEnum.VIOLATION, type: 'danger' }
] // 考核结果选项

/** 答卷状态枚举 */
export const ExamAnswerStatusEnum = {
  ANSWERING: 1, // 答题中
  JUDGING: 2, // 判分中
  MARKING: 3, // 待阅卷
  FINISHED: 4, // 已完成
  INVALID: 5 // 已作废
} as const

export const ExamAnswerStatusOptions: ExamEnumOption[] = [
  { label: '答题中', value: ExamAnswerStatusEnum.ANSWERING, type: 'primary' },
  { label: '判分中', value: ExamAnswerStatusEnum.JUDGING, type: 'warning' },
  { label: '待阅卷', value: ExamAnswerStatusEnum.MARKING, type: 'warning' },
  { label: '已完成', value: ExamAnswerStatusEnum.FINISHED, type: 'success' },
  { label: '已作废', value: ExamAnswerStatusEnum.INVALID, type: 'danger' }
] // 答卷状态选项

/** 阅卷状态枚举 */
export const ExamAnswerMarkStatusEnum = {
  NONE: 0, // 无需人工
  PENDING: 1, // 待阅卷
  FINISHED: 2 // 已完成
} as const

export const ExamAnswerMarkStatusOptions: ExamEnumOption[] = [
  { label: '待阅卷', value: ExamAnswerMarkStatusEnum.PENDING, type: 'warning' },
  { label: '已完成', value: ExamAnswerMarkStatusEnum.FINISHED, type: 'success' }
] // 阅卷状态选项

/** 试题阅卷状态枚举 */
export const ExamQuestionMarkStatusEnum = {
  AUTO: 0, // 自动判分
  PENDING: 1, // 待人工
  MANUAL: 2 // 已人工
} as const

/** 判分结果枚举 */
export const ExamAnswerResultEnum = {
  NONE: 0, // 未判
  RIGHT: 1, // 正确
  PARTIAL: 2, // 部分正确
  WRONG: 3 // 错误
} as const

export const ExamAnswerResultOptions: ExamEnumOption[] = [
  { label: '未判', value: ExamAnswerResultEnum.NONE, type: 'info' },
  { label: '正确', value: ExamAnswerResultEnum.RIGHT, type: 'success' },
  { label: '部分正确', value: ExamAnswerResultEnum.PARTIAL, type: 'warning' },
  { label: '错误', value: ExamAnswerResultEnum.WRONG, type: 'danger' }
] // 判分结果选项

export const ExamSubmitTypeOptions: ExamEnumOption[] = [
  { label: '主动交卷', value: 1, type: 'success' },
  { label: '超时收卷', value: 2, type: 'warning' },
  { label: '切屏收卷', value: 3, type: 'danger' },
  { label: '监考收卷', value: 4, type: 'danger' }
] // 交卷方式选项

/** 考试事件类型枚举 */
export const ExamEventTypeEnum = {
  SWITCH_SCREEN: 1, // 切屏
  BLUR: 2, // 失焦
  EXIT_FULLSCREEN: 3, // 退出全屏
  SESSION_TAKEOVER: 4, // 会话接管
  WARN: 11, // 监考警告
  EXTEND: 12, // 监考补时
  FORCE_SUBMIT: 13, // 监考强收
  VIOLATION: 14 // 违纪作废
} as const

export const ExamEventTypeOptions: ExamEnumOption[] = [
  { label: '切屏', value: ExamEventTypeEnum.SWITCH_SCREEN, type: 'warning' },
  { label: '窗口失焦', value: ExamEventTypeEnum.BLUR, type: 'warning' },
  { label: '退出全屏', value: ExamEventTypeEnum.EXIT_FULLSCREEN, type: 'warning' },
  { label: '更换设备', value: ExamEventTypeEnum.SESSION_TAKEOVER, type: 'warning' },
  { label: '监考警告', value: ExamEventTypeEnum.WARN, type: 'danger' },
  { label: '监考补时', value: ExamEventTypeEnum.EXTEND, type: 'success' },
  { label: '监考收卷', value: ExamEventTypeEnum.FORCE_SUBMIT, type: 'danger' },
  { label: '违纪作废', value: ExamEventTypeEnum.VIOLATION, type: 'danger' }
] // 考试事件类型选项

/** 考生端考试状态枚举 */
export const ExamPortalExamStatusEnum = {
  ANSWERING: 1, // 进行中
  NOT_STARTED: 2, // 未开始
  ENDED: 3, // 已结束
  WAIT_SCORE: 4, // 待出分
  READY: 5, // 待考
  RETAKE: 6, // 可补考
  FINISHED: 7 // 已完成
} as const

export const ExamPortalExamStatusOptions: ExamEnumOption[] = [
  { label: '答题中', value: ExamPortalExamStatusEnum.ANSWERING, type: 'danger' },
  { label: '未开始', value: ExamPortalExamStatusEnum.NOT_STARTED, type: 'info' },
  { label: '已结束', value: ExamPortalExamStatusEnum.ENDED, type: 'info' },
  { label: '待出分', value: ExamPortalExamStatusEnum.WAIT_SCORE, type: 'warning' },
  { label: '待考', value: ExamPortalExamStatusEnum.READY, type: 'primary' },
  { label: '可补考', value: ExamPortalExamStatusEnum.RETAKE, type: 'warning' },
  { label: '已完成', value: ExamPortalExamStatusEnum.FINISHED, type: 'success' }
] // 考生端考试状态选项

/** 考场操作结果枚举 */
export const ExamTakeResultEnum = {
  OK: 0, // 成功
  KICKED: 1, // 已在其它设备进入
  SUBMITTED: 2, // 已交卷
  STALE: 3, // 服务端已有更新的作答
  NEED_CONFIRM: 4 // 需要确认接管
} as const

export const ExamMarkActionTypeOptions: ExamEnumOption[] = [
  { label: '首次阅卷', value: 1, type: 'primary' },
  { label: '人工调分', value: 2, type: 'warning' },
  { label: '勘误重判', value: 3, type: 'danger' }
] // 改分类型选项

/** 刷题模式枚举 */
export const ExamPracticeModeEnum = {
  ORDER: 1, // 顺序练习
  RANDOM: 2, // 随机练习
  WRONG: 3 // 错题重练
} as const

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

/** 证书状态枚举 */
export const ExamCertificateStatusEnum = {
  VALID: 1, // 生效
  REVOKED: 2 // 已吊销
} as const

export const ExamCertificateStatusOptions: ExamEnumOption[] = [
  { label: '生效', value: ExamCertificateStatusEnum.VALID, type: 'success' },
  { label: '已吊销', value: ExamCertificateStatusEnum.REVOKED, type: 'danger' }
] // 证书状态选项

export const ExamCertificateIssueTypeOptions: ExamEnumOption[] = [
  { label: '自动颁证', value: 1, type: 'primary' },
  { label: '手动颁证', value: 2, type: 'warning' }
] // 证书颁发方式选项

/** 查询枚举名称 */
export const getExamEnumLabel = (options: ExamEnumOption[], value?: number | string) => {
  return options.find((option) => option.value === value)?.label ?? ''
}
