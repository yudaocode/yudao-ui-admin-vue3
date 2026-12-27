// ========== LMS 培训学习 ==========

/** LMS 字典类型 */
export const LMS_DICT_TYPE = {
  COURSE_STATUS: 'lms_course_status',
  LESSON_TYPE: 'lms_lesson_type',
  PLAN_STATUS: 'lms_plan_status',
  PLAN_TRAIN_MODE: 'lms_plan_train_mode',
  PLAN_JOIN_MODE: 'lms_plan_join_mode',
  PLAN_SCOPE_TYPE: 'lms_plan_scope_type',
  PLAN_USER_SOURCE: 'lms_plan_user_source',
  PLAN_USER_STATUS: 'lms_plan_user_status',
  PLAN_SCHEDULE_TYPE: 'lms_plan_schedule_type',
  PLAN_SCHEDULE_STATUS: 'lms_plan_schedule_status',
  LIVE_PLATFORM: 'lms_live_platform',
  ATTENDANCE_STATUS: 'lms_attendance_status',
  SIGN_TYPE: 'lms_sign_type',
  HOMEWORK_STATUS: 'lms_homework_status',
  QA_REPLY_STATUS: 'lms_qa_reply_status',
  CERT_TEMPLATE_TYPE: 'lms_cert_template_type',
  CERTIFICATE_SOURCE_TYPE: 'lms_certificate_source_type',
  CERTIFICATE_STATUS: 'lms_certificate_status',
  ENROLLMENT_STATUS: 'lms_enrollment_status',
  CREDIT_BIZ_TYPE: 'lms_credit_biz_type'
} as const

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
  SELF: 2, // 自主报名
  AUTO: 3 // 自动补入
} as const

/** LMS 计划学员状态 */
export const LmsPlanUserStatus = {
  PENDING: 0, // 待激活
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

/** LMS 直播平台 */
export const LmsLivePlatform = {
  NONE: 0, // 无
  TENCENT: 1, // 腾讯会议
  DINGTALK: 2, // 钉钉
  FEISHU: 3, // 飞书
  OTHER: 9 // 其他
} as const

/** LMS 考勤状态 */
export const LmsAttendanceStatus = {
  NORMAL: 1, // 正常
  LATE: 2, // 迟到
  EARLY_LEAVE: 3, // 早退
  LEAVE: 4, // 请假
  ABSENT: 5 // 缺勤
} as const

/** LMS 签到方式 */
export const LmsSignType = {
  SCAN: 1, // 扫码
  MANUAL: 2, // 管理员代签
  IMPORT: 3, // 直播导入
  SYSTEM: 4, // 系统补缺
  CODE: 5 // 口令签到
} as const

/** LMS 作业状态 */
export const LmsHomeworkStatus = {
  PENDING: 10, // 待批改
  APPROVED: 20, // 已通过
  REJECTED: 30 // 已退回
} as const

/** LMS 答复状态 */
export const LmsQaReplyStatus = {
  PENDING: 0, // 待回复
  REPLIED: 1 // 已回复
} as const

/** LMS 证书模板类型 */
export const LmsCertTemplateType = {
  TRAINING: 1, // 培训结业
  COMPLIANCE: 2, // 合规上岗
  HONOR: 3 // 荣誉表彰
} as const

/** LMS 证书来源类型 */
export const LmsCertificateSourceType = {
  COURSE: 1, // 课程证书
  PLAN: 2, // 计划证书
  REISSUE: 3 // 撤销后补发
} as const

/** LMS 证书状态 */
export const LmsCertificateStatus = {
  VALID: 'VALID', // 有效
  EXPIRING: 'EXPIRING', // 临期
  EXPIRED: 'EXPIRED', // 已过期
  REVOKED: 'REVOKED' // 已撤销
} as const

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
  MANUAL: 2, // 人工补录
  REVERSE: 3 // 冲正
} as const
