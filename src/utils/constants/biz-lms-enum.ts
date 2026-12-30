// ========== LMS 培训学习 ==========

export const LmsLecturerTypeOptions = [
  { label: '内部讲师', value: false }, // 非外聘
  { label: '外聘讲师', value: true } // 外聘
] // LMS 讲师类型的选项，取值为是否外聘

/** LMS 课程状态 */
export const LmsCourseStatusEnum = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  OFFLINE: 2 // 已下架
} as const

/** LMS 课程排序方式 */
export const LmsCourseSortTypeEnum = {
  DEFAULT: 0, // 默认排序
  HOT: 1, // 热门排序
  LATEST: 2 // 最新上线
} as const

/** LMS 课时类型 */
export const LmsLessonTypeEnum = {
  VIDEO: 1, // 视频
  AUDIO: 2, // 音频
  PDF: 3, // PDF
  ARTICLE: 4, // 图文
  LINK: 5, // 外链
  HOMEWORK: 6 // 作业
} as const

export const LmsLessonFinishedOptions = [
  { label: '已完成', value: true }, // 课时已完成，含人工核销
  { label: '未完成', value: false } // 课时未完成
] // LMS 课时完成状态的选项，取值为是否完成

/** LMS 培训计划状态 */
export const LmsPlanStatusEnum = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  FINISHED: 2, // 已结束
  CANCELLED: 3 // 已取消
} as const

/** LMS 培训方式 */
export const LmsPlanTrainModeEnum = {
  ONLINE: 1, // 纯线上
  OFFLINE: 2, // 纯面授
  MIXED: 3 // 混合
} as const

/** LMS 入班方式 */
export const LmsPlanJoinModeEnum = {
  ASSIGN: 1, // 仅指派
  SELF: 2, // 仅自主报名
  BOTH: 3 // 两者皆可
} as const

/** LMS 人群范围 */
export const LmsPlanScopeTypeEnum = {
  ALL: 0, // 不限
  DEPT: 1, // 部门
  POST: 2, // 岗位
  USER: 3 // 指定人员
} as const

/** LMS 学员来源 */
export const LmsPlanUserSourceEnum = {
  ASSIGN: 1, // 指派
  SELF: 2 // 自主报名
} as const

/** LMS 计划学员状态 */
export const LmsPlanUserStatusEnum = {
  TRAINING: 1, // 在训
  PASSED: 2, // 已结业
  FAILED: 3, // 未结业
  QUIT: 4 // 已退班
} as const

/** LMS 排课类型 */
export const LmsPlanScheduleTypeEnum = {
  OFFLINE: 1, // 线下面授
  LIVE: 2, // 外部直播
  OTHER: 3 // 其他活动
} as const

/** LMS 排课状态 */
export const LmsPlanScheduleStatusEnum = {
  NORMAL: 0, // 正常
  CANCELLED: 1 // 已取消
} as const

/** LMS 考勤状态 */
export const LmsAttendanceStatusEnum = {
  NORMAL: 1, // 正常
  LATE: 2, // 迟到
  EARLY_LEAVE: 3, // 早退
  LEAVE: 4, // 请假
  ABSENT: 5 // 缺勤
} as const

export const LMS_ATTENDANCE_UNSIGNED_OPTION = { label: '未签到', value: 0 } // LMS 考勤状态筛选的「未签到」选项，不属于考勤状态字典

/** LMS 签到方式 */
export const LmsSignTypeEnum = {
  SELF: 1, // 自助签到
  MANUAL: 2 // 管理员代签
} as const

/** LMS 作业状态 */
export const LmsHomeworkStatusEnum = {
  PENDING: 10, // 待批改
  APPROVED: 20, // 已通过
  REJECTED: 30 // 已退回
} as const

export const LmsHomeworkLatestOptions = [
  { label: '仅最新一轮', value: true }, // 每个课时只看最新一轮提交
  { label: '历史轮次', value: false } // 已被重新提交取代的轮次
] // LMS 作业提交轮次的选项，取值为是否最新一轮

export const LmsCourseQaReplyOptions = [
  { label: '待回复', value: false }, // 教学方未答复
  { label: '已回复', value: true } // 教学方已答复
] // LMS 答疑答复状态的选项，取值为是否已答复

export const LmsCourseQaHiddenOptions = [
  { label: '显示中', value: false }, // 学员端可见
  { label: '已隐藏', value: true } // 学员端不可见
] // LMS 答疑隐藏状态的选项，取值为是否隐藏

/** LMS 证书来源类型 */
export const LmsCertificateSourceTypeEnum = {
  COURSE: 1, // 课程证书
  PLAN: 2 // 计划证书
} as const

/** LMS 证书状态 */
export const LmsCertificateStatusEnum = {
  VALID: 1, // 有效
  EXPIRING: 2, // 临期
  EXPIRED: 3, // 已过期
  REVOKED: 4 // 已撤销
} as const

export const LMS_CERTIFICATE_TEMPLATE_NONE_OPTION = { label: '不发证', value: 0 } // LMS 证书模板选择器的「不发证」选项，0 表示不发证

export const LMS_CERTIFICATE_VERIFY_STATUS_MAP: Record<
  number,
  { icon: 'error' | 'success' | 'warning'; title: string }
> = {
  [LmsCertificateStatusEnum.VALID]: { icon: 'success', title: '证书有效' }, // 有效
  [LmsCertificateStatusEnum.EXPIRING]: { icon: 'success', title: '证书有效，即将到期' }, // 临期
  [LmsCertificateStatusEnum.EXPIRED]: { icon: 'warning', title: '证书已过期' }, // 已过期
  [LmsCertificateStatusEnum.REVOKED]: { icon: 'error', title: '证书已撤销' } // 已撤销
} // LMS 证书验真状态的图标与标题；验真页免登录，不加载字典，所以在这里枚举

/** LMS 选课风险类型 */
export const LmsEnrollmentRiskTypeEnum = {
  SILENT: 1, // 静默未学
  OVERDUE: 2, // 已逾期
  EXPIRING: 3 // 临期预警
} as const

export const LmsEnrollmentRiskTypeOptions = [
  { label: '静默未学', value: LmsEnrollmentRiskTypeEnum.SILENT, tagType: 'info' }, // 超过静默阈值天数未学习
  { label: '已逾期', value: LmsEnrollmentRiskTypeEnum.OVERDUE, tagType: 'danger' }, // 已过截止时间仍未完课
  { label: '临期预警', value: LmsEnrollmentRiskTypeEnum.EXPIRING, tagType: 'warning' } // 3 日内到期仍未完课
] as const // LMS 选课风险类型的选项，tagType 为风险标签颜色

export const LMS_ENROLLMENT_RISK_ALL_OPTION = { label: '全部风险', value: 0 } // LMS 风险名单筛选的「全部风险」选项，0 表示不限风险类型

export const LmsEnrollmentSilentDaysOptions = [
  { label: '3 天未学', value: 3 },
  { label: '7 天未学', value: 7 }, // 默认阈值
  { label: '14 天未学', value: 14 },
  { label: '30 天未学', value: 30 }
] as const // LMS 静默未学阈值的选项，取值为未学习天数

/** LMS 选课状态 */
export const LmsEnrollmentStatusEnum = {
  NOT_STARTED: 0, // 未开始
  LEARNING: 10, // 学习中
  FINISHED: 20, // 已完成
  WITHDRAWN: 30 // 已退课
} as const

/** LMS 学分流水类型 */
export const LmsCreditBizTypeEnum = {
  COURSE: 1, // 课程完课
  MANUAL: 2 // 人工调整
} as const

export const LmsCreditViewOptions = [
  { label: '个人汇总', value: 'user' }, // 按学员汇总年度学分
  { label: '学分流水', value: 'record' } // 逐条学分流水
] as const // LMS 学分记录页的视图选项

export const LmsNoteColorOptions = [
  { label: '黄色', value: 'yellow', color: '#f5c400', background: '#fff3bf' }, // 默认颜色
  { label: '绿色', value: 'green', color: '#52c41a', background: '#dcf5d0' },
  { label: '蓝色', value: 'blue', color: '#409eff', background: '#d9ecff' },
  { label: '粉色', value: 'pink', color: '#eb2f96', background: '#ffdcec' },
  { label: '紫色', value: 'purple', color: '#9254de', background: '#ece0ff' }
] as const // LMS 学习笔记高亮颜色的选项；color 为圆点与摘录竖线颜色，background 为高亮底色，需与课时查看器中的高亮样式保持一致
