// ========== LMS 培训学习 ==========

/** LMS 字典类型 */
export const LMS_DICT_TYPE = {
  COURSE_STATUS: 'lms_course_status', // 课程状态
  LESSON_TYPE: 'lms_lesson_type', // 课时类型
  PLAN_STATUS: 'lms_plan_status', // 培训计划状态
  PLAN_TRAIN_MODE: 'lms_plan_train_mode', // 培训方式
  PLAN_JOIN_MODE: 'lms_plan_join_mode', // 入班方式
  PLAN_SCOPE_TYPE: 'lms_plan_scope_type', // 人群范围
  PLAN_USER_SOURCE: 'lms_plan_user_source', // 学员来源
  PLAN_USER_STATUS: 'lms_plan_user_status', // 计划学员状态
  PLAN_SCHEDULE_TYPE: 'lms_plan_schedule_type', // 排课类型
  PLAN_SCHEDULE_STATUS: 'lms_plan_schedule_status', // 排课状态
  LIVE_PLATFORM: 'lms_live_platform', // 直播平台
  ATTENDANCE_STATUS: 'lms_attendance_status', // 考勤状态
  SIGN_TYPE: 'lms_sign_type', // 签到方式
  HOMEWORK_STATUS: 'lms_homework_status', // 作业状态
  CERTIFICATE_SOURCE_TYPE: 'lms_certificate_source_type', // 证书来源类型
  CERTIFICATE_STATUS: 'lms_certificate_status', // 证书状态
  ENROLLMENT_STATUS: 'lms_enrollment_status', // 选课状态
  CREDIT_BIZ_TYPE: 'lms_credit_biz_type' // 学分流水类型
} as const

export const LmsLecturerTypeOptions = [
  { label: '内部讲师', value: false }, // 非外聘
  { label: '外聘讲师', value: true } // 外聘
] // LMS 讲师类型的选项，取值为是否外聘

/** LMS 课程状态 */
export const LmsCourseStatus = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  OFFLINE: 2 // 已下架
} as const

/** LMS 课时类型 */
export const LmsLessonType = {
  VIDEO: 1, // 视频
  AUDIO: 2, // 音频
  PDF: 3, // PDF
  ARTICLE: 4, // 图文
  LINK: 5, // 外链
  HOMEWORK: 6 // 作业
} as const

/** LMS 培训计划状态 */
export const LmsPlanStatus = {
  DRAFT: 0, // 草稿
  PUBLISHED: 1, // 已发布
  FINISHED: 2, // 已结束
  CANCELLED: 3 // 已取消
} as const

/** LMS 培训方式 */
export const LmsPlanTrainMode = {
  ONLINE: 1, // 纯线上
  OFFLINE: 2, // 纯面授
  MIXED: 3 // 混合
} as const

/** LMS 入班方式 */
export const LmsPlanJoinMode = {
  ASSIGN: 1, // 仅指派
  SELF: 2, // 仅自主报名
  BOTH: 3 // 两者皆可
} as const

/** LMS 人群范围 */
export const LmsPlanScopeType = {
  ALL: 0, // 不限
  DEPT: 1, // 部门
  POST: 2, // 岗位
  USER: 3 // 指定人员
} as const

/** LMS 学员来源 */
export const LmsPlanUserSource = {
  ASSIGN: 1, // 指派
  SELF: 2 // 自主报名
} as const

/** LMS 计划学员状态 */
export const LmsPlanUserStatus = {
  TRAINING: 1, // 在训
  PASSED: 2, // 已结业
  FAILED: 3, // 未结业
  QUIT: 4 // 已退班
} as const

/** LMS 排课类型 */
export const LmsPlanScheduleType = {
  OFFLINE: 1, // 线下面授
  LIVE: 2, // 外部直播
  OTHER: 3 // 其他活动
} as const

/** LMS 排课状态 */
export const LmsPlanScheduleStatus = {
  NORMAL: 0, // 正常
  CANCELLED: 1 // 已取消
} as const

/** LMS 考勤状态 */
export const LmsAttendanceStatus = {
  NORMAL: 1, // 正常
  LATE: 2, // 迟到
  EARLY_LEAVE: 3, // 早退
  LEAVE: 4, // 请假
  ABSENT: 5 // 缺勤
} as const

export const LMS_ATTENDANCE_UNSIGNED_OPTION = { label: '未签到', value: 0 } // LMS 考勤状态筛选的「未签到」选项，不属于考勤状态字典

/** LMS 签到方式 */
export const LmsSignType = {
  SELF: 1, // 自助签到
  MANUAL: 2 // 管理员代签
} as const

/** LMS 作业状态 */
export const LmsHomeworkStatus = {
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
export const LmsCertificateSourceType = {
  COURSE: 1, // 课程证书
  PLAN: 2 // 计划证书
} as const

/** LMS 证书状态 */
export const LmsCertificateStatus = {
  VALID: 1, // 有效
  EXPIRING: 2, // 临期
  EXPIRED: 3, // 已过期
  REVOKED: 4 // 已撤销
} as const

export const LMS_CERTIFICATE_VERIFY_STATUS_MAP: Record<
  number,
  { icon: 'error' | 'success' | 'warning'; title: string }
> = {
  [LmsCertificateStatus.VALID]: { icon: 'success', title: '证书有效' }, // 有效
  [LmsCertificateStatus.EXPIRING]: { icon: 'success', title: '证书有效，即将到期' }, // 临期
  [LmsCertificateStatus.EXPIRED]: { icon: 'warning', title: '证书已过期' }, // 已过期
  [LmsCertificateStatus.REVOKED]: { icon: 'error', title: '证书已撤销' } // 已撤销
} // LMS 证书验真状态的图标与标题；验真页免登录，不加载字典，所以在这里枚举

/** LMS 选课状态 */
export const LmsEnrollmentStatus = {
  NOT_STARTED: 0, // 未开始
  LEARNING: 10, // 学习中
  FINISHED: 20, // 已完成
  WITHDRAWN: 30 // 已退课
} as const

/** LMS 学分流水类型 */
export const LmsCreditBizType = {
  COURSE: 1, // 课程完课
  MANUAL: 2 // 人工调整
} as const

export const LmsCreditViewOptions = [
  { label: '个人汇总', value: 'user' }, // 按学员汇总年度学分
  { label: '学分流水', value: 'record' } // 逐条学分流水
] as const // LMS 学分记录页的视图选项
