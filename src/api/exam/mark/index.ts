import type { ExamExaminationRespVO } from '@/api/exam/examination'
import type {
  ExamQuestionMediaConfig,
  ExamQuestionOption,
  ExamQuestionStandardAnswer,
  ExamScoreRule
} from '@/api/exam/question'

import request from '@/config/axios'

/** 阅卷答卷分页 Request VO */
export interface ExamMarkPageReqVO extends PageParam {
  examinationId?: number // 考试编号
  markStatus?: number // 阅卷状态，参见 ExamAnswerMarkStatusEnum 枚举
  submitTime?: string[] // 交卷时间
}

/** 阅卷答卷 Response VO；不返回成绩与及格线，避免影响打分 */
export interface ExamMarkAnswerRespVO {
  id: number // 答卷编号
  examinationId: number // 考试编号
  examName?: string // 考试名称
  anonymous: boolean // 是否匿名阅卷
  nickname?: string // 考生姓名；匿名阅卷时为空
  deptName?: string // 考生部门；匿名阅卷时为空
  submitTime: Date // 交卷时间
  pendingCount: number // 未打分的题数
  manualCount: number // 需要人工阅卷的题数
  markStatus: number // 阅卷状态，参见 ExamAnswerMarkStatusEnum 枚举
  markerUserId?: number // 阅卷人编号；完成阅卷后为实际的阅卷人
  markerUserName?: string // 阅卷人姓名
  markTime?: Date // 完成阅卷时间
}

/** 答卷详情 Response VO；用于阅卷人、管理员，考生使用独立的 VO */
export interface ExamAnswerDetailRespVO {
  id: number // 答卷编号
  examinationId: number // 考试编号
  examName: string // 考试名称
  anonymous: boolean // 是否匿名阅卷；为是时，考生信息都为空
  nickname?: string // 考生姓名
  deptName?: string // 考生部门
  attemptIndex?: number // 第几次作答
  startTime: Date // 开考时间
  submitTime?: Date // 交卷时间
  submitType?: number // 交卷方式，参见 ExamSubmitTypeEnum 枚举
  switchCount?: number // 切屏次数；阅卷人不可见
  status: number // 答卷状态，参见 ExamAnswerStatusEnum 枚举
  editable: boolean // 是否可以打分
  fullScore: number // 满分
  passScore?: number // 及格分数；阅卷人不可见
  objectiveScore?: number // 客观分；阅卷人不可见
  subjectiveScore?: number // 主观分；阅卷人不可见
  totalScore?: number // 总分；阅卷人不可见
  passed?: boolean // 是否及格；阅卷人不可见，未出分时为空
  sections: ExamAnswerDetailSectionRespVO[] // 大题列表
  questions: ExamAnswerDetailQuestionRespVO[] // 试题列表
}

/** 单题打分 Request VO */
export interface ExamMarkScoreReqVO {
  answerId: number // 答卷编号
  id: number // 答卷试题编号
  score: number // 得分
  remark?: string // 评语
}

/** 改分 Request VO */
export interface ExamMarkAdjustReqVO {
  answerId: number // 答卷编号
  id: number // 答卷试题编号
  score: number // 新的得分
  reason: string // 改分原因
}

/** 改分结果 Response VO */
export interface ExamMarkAdjustRespVO {
  oldTotalScore: number // 答卷的原总分
  newTotalScore: number // 答卷的新总分
  oldPassStatus: number // 考生的原考核结果，参见 ExamPassStatusEnum 枚举
  newPassStatus: number // 考生的新考核结果，参见 ExamPassStatusEnum 枚举
}

/** 试题勘误 Request VO */
export interface ExamCorrectionSaveReqVO {
  examinationId: number // 考试编号
  questionId: number // 试题编号
  fullScore: boolean // 是否全员满分，包含未作答的考生
  standardAnswer?: ExamQuestionStandardAnswer // 修正后的答案，不是全员满分时必填
  reason: string // 勘误原因
}

/** 试题勘误结果 Response VO */
export interface ExamCorrectionResultRespVO {
  totalCount: number // 重新判分的答卷数
  upCount: number // 分数上升的答卷数
  downCount: number // 分数下降的答卷数
  failCount: number // 处理失败的答卷数；可以重新执行，不会重复计分
}

/** 阅卷流水 Response VO */
export interface ExamMarkRecordRespVO {
  id: number // 编号
  answerQuestionId: number // 答卷试题编号
  actionType: number // 类型，参见 ExamMarkActionTypeEnum 枚举
  oldScore: number // 原得分
  newScore: number // 新得分
  reason?: string // 评语或原因
  operatorUserId?: number // 操作人编号
  operatorUserName?: string // 操作人姓名
  createTime: Date // 操作时间
}

/** 大题 */
export interface ExamAnswerDetailSectionRespVO {
  key: string // 大题标识
  title: string // 大题标题
}

/** 试题 */
export interface ExamAnswerDetailQuestionRespVO {
  id: number // 答卷试题编号
  questionId: number // 试题编号
  sectionKey: string // 大题标识
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  fullScore: number // 满分
  stem: string // 题干
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  options?: ExamQuestionOption[] // 选项列表，按考生看到的顺序
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案
  scoreRule?: ExamScoreRule // 判分规则
  analysis?: string // 答案解析
  userAnswer?: string[] // 作答
  result: number // 判分结果，参见 ExamAnswerResultEnum 枚举
  autoScore?: number // 自动判分的得分
  finalScore?: number // 最终得分
  scoreRemark?: string // 判分说明
  markStatus: number // 阅卷状态，参见 ExamQuestionMarkStatusEnum 枚举
  markRemark?: string // 评语
}

/** 查询可以阅卷的考试精简列表 */
export const getMarkExamSimpleList = async () => {
  return await request.get<ExamExaminationRespVO[]>({ url: '/exam/mark/exam-simple-list' })
}

/** 查询阅卷的答卷分页 */
export const getMarkAnswerPage = async (params: ExamMarkPageReqVO) => {
  return await request.get<PageResult<ExamMarkAnswerRespVO>>({
    url: '/exam/mark/answer-page',
    params
  })
}

/** 查询阅卷的答卷详情 */
export const getMarkAnswerDetail = async (answerId: number) => {
  return await request.get<ExamAnswerDetailRespVO>({
    url: '/exam/mark/get-detail?answerId=' + answerId
  })
}

/** 查询管理员的答卷详情 */
export const getAnswerDetail = async (id: number) => {
  return await request.get<ExamAnswerDetailRespVO>({ url: '/exam/mark/get-answer-detail?id=' + id })
}

/** 单题打分 */
export const scoreQuestion = async (data: ExamMarkScoreReqVO) => {
  return await request.put<boolean>({ url: '/exam/mark/score', data })
}

/** 完成阅卷 */
export const finishAnswer = async (answerId: number) => {
  return await request.put<boolean>({ url: '/exam/mark/finish?answerId=' + answerId })
}

/** 改分 */
export const adjustScore = async (data: ExamMarkAdjustReqVO) => {
  return await request.put<ExamMarkAdjustRespVO>({ url: '/exam/mark/adjust', data })
}

/** 执行勘误 */
export const createCorrection = async (data: ExamCorrectionSaveReqVO) => {
  return await request.post<ExamCorrectionResultRespVO>({
    url: '/exam/mark/create-correction',
    data
  })
}

/** 查询答卷的阅卷流水列表 */
export const getMarkRecordList = async (answerId: number) => {
  return await request.get<ExamMarkRecordRespVO[]>({
    url: '/exam/mark/record-list?answerId=' + answerId
  })
}
