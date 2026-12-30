import type { ExamRankRespVO } from '@/api/exam/examination/statistics'

import request from '@/config/axios'

/** 考试中心的考试概览 Response VO */
export interface ExamPortalExamOverviewRespVO {
  serverTime: Date // 服务器时间，用于校准倒计时
  pendingCount: number // 待考的考试数，包含未开始、待考、可补考
  answeringCount: number // 进行中的考试数
  finishedCount: number // 已完成的考试数，包含待出分
  passedCount: number // 已通过的考试数，只统计已公布的成绩
  exams: ExamPortalExamRespVO[] // 进行中、待考的考试列表
}

/** 考试中心的考前确认 Response VO */
export interface ExamPortalPreCheckRespVO extends ExamPortalExamRespVO {
  notice?: string // 考前须知
  questionCount: number // 总题数
  minSubmitMinutes: number // 最短交卷时间，单位：分钟；0 表示不限
  maxSwitchCount: number // 切屏上限；0 表示只记录
  singleSession: boolean // 是否只允许一个设备答题
}

/** 考试中心的考试 Response VO */
export interface ExamPortalExamRespVO {
  id: number // 考试编号
  name: string // 考试名称
  startTime: Date // 开考时间
  endTime: Date // 截止时间，已包含个人调整
  entryEndTime: Date // 最晚进场时间
  durationMinutes: number // 作答限时，已包含个人加时，单位：分钟；0 表示不限
  fullScore: number // 满分
  passScore: number // 及格分数
  attemptCount: number // 已考次数
  remainingCount?: number // 剩余次数，为空表示不限
  passwordRequired: boolean // 是否需要考场口令
  displayStatus: number // 考试状态，参见 ExamPortalExamStatusEnum 枚举
  answeringAnswerId?: number // 答题中的答卷编号
  deadlineTime?: Date // 答题中答卷的截止时间
  finalScore?: number // 最终成绩；成绩未公布时为空
  passStatus?: number // 考核结果，参见 ExamPassStatusEnum 枚举；成绩未公布时为空
  rankVisible: boolean // 成绩排名是否可见
  favorite?: boolean // 是否已收藏；考前确认信息不返回
  attemptUserCount?: number // 参考人数；考前确认信息不返回
  favoriteCount?: number // 收藏人数；考前确认信息不返回
}

/** 查询我的考试概览 */
export const getExamOverview = async () => {
  return await request.get<ExamPortalExamOverviewRespVO>({ url: '/exam/portal/exam/get-overview' })
}

/** 查询考前确认信息 */
export const getPreCheck = async (examinationId: number) => {
  return await request.get<ExamPortalPreCheckRespVO>({
    url: '/exam/portal/exam/get-pre-check?examinationId=' + examinationId
  })
}

/** 查询考试的成绩排名 */
export const getExamRank = async (examinationId: number) => {
  return await request.get<ExamRankRespVO>({
    url: '/exam/portal/exam/get-rank?examinationId=' + examinationId
  })
}
