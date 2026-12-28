import type { ExamQuestionOption, ExamQuestionStandardAnswer } from '@/api/exam/question'

import request from '@/config/axios'

/** 考生端的考试概览 Response VO */
export interface ExamPortalExamOverviewRespVO {
  serverTime: Date // 服务器时间，用于校准倒计时
  pendingCount: number // 待考的考试数，包含未开始、待考、可补考
  answeringCount: number // 进行中的考试数
  finishedCount: number // 已完成的考试数，包含待出分
  passedCount: number // 已通过的考试数，只统计已公布的成绩
  exams: ExamPortalExamRespVO[] // 进行中、待考的考试列表
}

/** 考生端的考前确认 Response VO */
export interface ExamPortalPreCheckRespVO extends ExamPortalExamRespVO {
  notice?: string // 考前须知
  questionCount: number // 总题数
  minSubmitMinutes: number // 最短交卷时间，单位：分钟；0 表示不限
  maxSwitchCount: number // 切屏上限；0 表示只记录
  singleSession: boolean // 是否只允许一个设备答题
}

/** 考生端的开考 Request VO */
export interface ExamPortalAnswerStartReqVO {
  examinationId: number // 考试编号
  password?: string // 考场口令
}

/** 考生端的历史答卷 Response VO */
export interface ExamPortalAnswerRespVO {
  id: number // 答卷编号
  examinationId: number // 考试编号
  examName?: string // 考试名称
  attemptIndex: number // 第几次作答
  submitTime?: Date // 交卷时间
  submitType?: number // 交卷方式，参见 ExamSubmitTypeEnum 枚举
  invalid: boolean // 是否违纪作废
  scoreVisible: boolean // 成绩是否已公布
  fullScore?: number // 满分
  totalScore?: number // 成绩；未公布时为空
  passed?: boolean // 是否及格；未公布时为空
}

/** 考生端的答卷详情 Response VO */
export interface ExamPortalAnswerDetailRespVO {
  id: number // 答卷编号
  examName: string // 考试名称
  attemptIndex: number // 第几次作答
  startTime: Date // 开考时间
  submitTime?: Date // 交卷时间
  submitType?: number // 交卷方式，参见 ExamSubmitTypeEnum 枚举
  fullScore: number // 满分
  passScore: number // 及格分数
  totalScore: number // 成绩
  passed: boolean // 是否及格
  adjusted: boolean // 成绩是否经过复核调整
  answerVisible: boolean // 答案与解析是否可见
  sections: ExamPortalAnswerDetailSectionRespVO[] // 大题列表
  questions: ExamPortalAnswerDetailQuestionRespVO[] // 试题列表
}

/** 考生端的考试 Response VO */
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
}

/** 大题 */
export interface ExamPortalAnswerDetailSectionRespVO {
  key: string // 大题标识
  title: string // 大题标题
  score: number // 得分
  fullScore: number // 满分
}

/** 试题 */
export interface ExamPortalAnswerDetailQuestionRespVO {
  id: number // 答卷试题编号
  sectionKey: string // 大题标识
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  fullScore: number // 满分
  stem: string // 题干
  options?: ExamQuestionOption[] // 选项列表，按考生看到的顺序
  userAnswer?: string[] // 作答
  finalScore?: number // 得分；答案不可见时为空
  result?: number // 判分结果，参见 ExamAnswerResultEnum 枚举；答案不可见时为空
  scoreRemark?: string // 判分说明；答案不可见时为空
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案；答案不可见时为空
  analysis?: string // 答案解析；答案不可见时为空
  markRemark?: string // 阅卷评语；答案不可见时为空
}

/** 查询我的考试概览 */
export const getExamOverview = async () => {
  return await request.get<ExamPortalExamOverviewRespVO>({ url: '/exam/portal-exam/get-overview' })
}

/** 查询考前确认信息 */
export const getPreCheck = async (examinationId: number) => {
  return await request.get<ExamPortalPreCheckRespVO>({
    url: '/exam/portal-exam/get-pre-check?examinationId=' + examinationId
  })
}

/** 开考 */
export const startAnswer = async (data: ExamPortalAnswerStartReqVO) => {
  return await request.post<number>({ url: '/exam/portal-exam/start-answer', data })
}

/** 查询我的历史答卷分页 */
export const getAnswerPage = async (params: PageParam) => {
  return await request.get<PageResult<ExamPortalAnswerRespVO>>({
    url: '/exam/portal-exam/answer-page',
    params
  })
}

/** 查询我的答卷详情 */
export const getAnswerDetail = async (id: number) => {
  return await request.get<ExamPortalAnswerDetailRespVO>({
    url: '/exam/portal-exam/get-answer-detail?id=' + id
  })
}
