/** 公文套红模板分隔线样式 */
export const OaOfficialDocSeparatorType = {
  SINGLE: 0,
  DOUBLE: 1
} as const

/** OA 考勤类型 */
export const OA_ATTENDANCE_TYPE = {
  CLOCK_IN: 1,
  CLOCK_OUT: 2,
  LEAVE: 3,
  TRAVEL: 4
} as const

/** OA 优先级 */
export const OA_PRIORITY = {
  NORMAL: 1,
  IMPORTANT: 2,
  URGENT: 3
} as const

/** OA 工作计划类型选项 */
export const OA_PLAN_TYPE = {
  DAY: 1,
  WEEK: 2,
  MONTH: 3
} as const

/** OA 工作汇报类型 */
export const OA_WORK_REPORT_TYPE = {
  DAILY: 1,
  WEEKLY: 2,
  MONTHLY: 3
} as const

/** OA 笔记类型 */
export const OA_NOTE_TYPE = {
  MINE: 1,
  COMPANY: 2,
  SHARED: 3
} as const

/** OA 讨论类型 */
export const OA_DISCUSSION_TYPE = {
  ANNOUNCEMENT: 1,
  DISCUSSION: 2,
  VOTE: 3
} as const

/** OA 任务状态 */
export const OA_TASK_STATUS = {
  NEW: 1,
  RECEIVED: 2,
  IN_PROGRESS: 3,
  SUBMITTED: 4,
  COMPLETED: 5
} as const

/** OA 车辆归还状态 */
export const OA_VEHICLE_RETURN_STATUS = {
  NOT_EFFECTIVE: 0,
  PENDING_RETURN: 1,
  RETURNING: 2,
  RETURNED: 3
} as const

/** 用印申请类型 */
export const OaSealApplyType = {
  CONTRACT: 1,
  AGREEMENT: 2,
  CERTIFICATE: 3,
  AUTHORIZATION: 4,
  OTHER: 5
} as const

/** 用印方式 */
export const OaSealUseMode = {
  ONSITE: 1,
  BORROW: 2
} as const
