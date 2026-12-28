import request from '@/config/axios'

/** 在考监控汇总 Response VO */
export interface ExamMonitorSummaryRespVO {
  serverTime: Date // 服务器时间，用于校准倒计时
  candidateCount: number // 应考人数
  notStartedCount: number // 未开考人数
  answeringCount: number // 答题中的答卷数
  onlineCount: number // 答题中且在线的答卷数
  submittedCount: number // 已交卷，且没有再次答题的人数
  warnCount: number // 切屏次数达到 2 次的在考答卷数
}

/** 在考监控答卷分页 Request VO */
export interface ExamMonitorAnswerPageReqVO extends PageParam {
  examinationId: number // 考试编号
  nickname?: string // 姓名
  status?: number // 答卷状态，参见 ExamAnswerStatusEnum 枚举
  online?: boolean // 是否在线；只对答题中的答卷有效
}

/** 在考监控答卷 Response VO */
export interface ExamMonitorAnswerRespVO {
  id: number // 答卷编号
  candidateId: number // 考生编号
  nickname?: string // 姓名
  deptName?: string // 部门名称
  attemptIndex: number // 第几次作答
  status: number // 答卷状态，参见 ExamAnswerStatusEnum 枚举
  answeredCount: number // 已答题数
  totalCount: number // 总题数
  startTime: Date // 开考时间
  deadlineTime: Date // 截止时间
  submitTime?: Date // 交卷时间
  submitType?: number // 交卷方式，参见 ExamSubmitTypeEnum 枚举
  switchCount: number // 切屏次数
  lastHeartbeatTime?: Date // 最近心跳时间
  online: boolean // 是否在线
  userIp?: string // 考生 IP
  extraMinutes?: number // 个人加时，单位：分钟
}

/** 答卷事件 Response VO */
export interface ExamAnswerEventRespVO {
  id: number // 编号
  eventType: number // 事件类型，参见 ExamEventTypeEnum 枚举
  durationMs?: number // 离开时长，单位：毫秒
  payload?: ExamAnswerEventPayload // 事件内容
  operatorUserId?: number // 操作人编号，为空表示系统或考生触发
  operatorUserName?: string // 操作人姓名
  userIp?: string // 考生 IP
  createTime: Date // 发生时间
}

/** 监考警告 Request VO */
export interface ExamMonitorWarnReqVO {
  answerId: number // 答卷编号
  message: string // 警告内容
}

/** 监考补时 Request VO */
export interface ExamMonitorExtendReqVO {
  answerId: number // 答卷编号
  minutes: number // 补时，单位：分钟
  reason: string // 补时原因
}

/** 违纪作废 Request VO */
export interface ExamMonitorViolateReqVO {
  answerId: number // 答卷编号
  reason: string // 违纪原因
}

/** 考试事件载荷 */
export interface ExamAnswerEventPayload {
  message?: string // 警告内容，或强收、作废、补时的原因
  minutes?: number // 补时分钟数
}

/** 查询在考监控汇总 */
export const getMonitorSummary = async (examinationId: number) => {
  return await request.get<ExamMonitorSummaryRespVO>({
    url: '/exam/monitor/get-summary?examinationId=' + examinationId
  })
}

/** 查询在考监控的答卷分页 */
export const getMonitorAnswerPage = async (params: ExamMonitorAnswerPageReqVO) => {
  return await request.get<PageResult<ExamMonitorAnswerRespVO>>({
    url: '/exam/monitor/answer-page',
    params
  })
}

/** 查询答卷的事件列表 */
export const getAnswerEventList = async (answerId: number) => {
  return await request.get<ExamAnswerEventRespVO[]>({
    url: '/exam/monitor/event-list?answerId=' + answerId
  })
}

/** 发送监考警告 */
export const warnAnswer = async (data: ExamMonitorWarnReqVO) => {
  return await request.post<boolean>({ url: '/exam/monitor/warn', data })
}

/** 监考补时 */
export const extendAnswer = async (data: ExamMonitorExtendReqVO) => {
  return await request.put<boolean>({ url: '/exam/monitor/extend', data })
}

/** 监考强制收卷 */
export const forceSubmitAnswer = async (answerId: number) => {
  return await request.put<boolean>({ url: '/exam/monitor/force-submit?answerId=' + answerId })
}

/** 违纪作废 */
export const violateAnswer = async (data: ExamMonitorViolateReqVO) => {
  return await request.put<boolean>({ url: '/exam/monitor/violate', data })
}
