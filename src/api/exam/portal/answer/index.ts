import type {
  ExamQuestionMediaConfig,
  ExamQuestionOption,
  ExamQuestionStandardAnswer
} from '@/api/exam/question'

import request from '@/config/axios'

/** 考试中心的开考 Request VO */
export interface ExamPortalAnswerStartReqVO {
  examinationId: number // 考试编号
  password?: string // 考场口令
}

/** 考试中心的历史答卷 Response VO */
export interface ExamPortalAnswerRespVO {
  id: number // 答卷编号
  examinationId: number // 考试编号
  examName?: string // 考试名称
  attemptIndex: number // 第几次作答
  submitTime?: Date // 交卷时间
  submitType?: number // 交卷方式，参见 ExamSubmitTypeEnum 枚举
  invalid: boolean // 是否违纪作废
  scoreVisible: boolean // 成绩是否已公布
  rankVisible?: boolean // 成绩排名是否可见
  fullScore?: number // 满分
  totalScore?: number // 成绩；未公布时为空
  passed?: boolean // 是否及格；未公布时为空
  favorite: boolean // 是否已收藏该考试
}

/** 考试中心的答卷详情 Response VO */
export interface ExamPortalAnswerDetailRespVO {
  id: number // 答卷编号
  examinationId?: number // 考试编号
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
  rankVisible?: boolean // 成绩排名是否可见
  rank?: number // 本场考试的名次，按最终成绩计算；排名不可见或未上榜时为空
  rankTotal?: number // 本场考试参与排名的总人数；排名不可见时为空
  sections: ExamPortalAnswerDetailSectionRespVO[] // 大题列表
  questions: ExamPortalAnswerDetailQuestionRespVO[] // 试题列表
}

/** 进入考场 Request VO */
export interface ExamPortalAnswerEnterReqVO {
  answerId: number // 答卷编号
}

/** 进入考场 Response VO */
export interface ExamPortalAnswerEnterRespVO extends ExamPortalAnswerStateRespVO {
  sessionToken?: string // 会话令牌
  examinationId?: number // 考试编号
  examName?: string // 考试名称
  nickname?: string // 考生姓名
  deptName?: string // 考生部门
  fullScore?: number // 满分
  minSubmitTime?: Date // 最早交卷时间
  watermarkEnabled?: boolean // 是否开启考场防拍屏水印
  forbidCopy?: boolean // 是否禁止复制、右键与快捷键
  sections?: ExamPortalAnswerEnterSectionRespVO[] // 大题列表
  questions?: ExamPortalAnswerEnterQuestionRespVO[] // 试题列表
}

/** 考场保存作答 Request VO */
export interface ExamPortalAnswerSaveReqVO extends ExamPortalAnswerBaseReqVO {
  items: ExamPortalAnswerItemReqVO[] // 作答列表
}

/** 考场基础 Request VO */
export interface ExamPortalAnswerBaseReqVO {
  answerId: number // 答卷编号
  sessionToken?: string // 会话令牌，进入考场时返回
}

/** 考场播放听力音频 Request VO */
export interface ExamPortalAnswerPlayAudioReqVO extends ExamPortalAnswerBaseReqVO {
  questionId: number // 答卷试题编号，进入考场时返回
}

/** 考场播放听力音频 Response VO */
export interface ExamPortalAnswerPlayAudioRespVO {
  audioPlayCount: number // 已播放次数，包含本次
  audioPlayLimit?: number // 播放上限，为空表示不限制
  remainingCount?: number // 剩余播放次数，为空表示不限制
}

/** 考场状态 Response VO */
export interface ExamPortalAnswerStateRespVO {
  result: number // 结果，参见 ExamPortalAnswerResultEnum 枚举
  serverTime: Date // 服务器时间，用于校准倒计时
  deadlineTime?: Date // 答卷的截止时间
  paused: boolean // 考试是否已暂停；暂停期间锁定作答，不会保存答案
  switchCount?: number // 切屏次数
  maxSwitchCount?: number // 切屏上限；0 表示只记录
  notices?: ExamPortalAnswerNoticeRespVO[] // 最近的监考通知列表，按发送时间正序
}

/** 大题 */
export interface ExamPortalAnswerEnterSectionRespVO {
  key: string // 大题标识
  title: string // 大题标题
}

/** 试题 */
export interface ExamPortalAnswerEnterQuestionRespVO {
  id: number // 答卷试题编号
  sectionKey: string // 大题标识
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  fullScore: number // 满分
  ruleText?: string // 判分说明
  stem: string // 题干
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  audioPlayCount?: number // 听力音频已播放次数
  options?: ExamQuestionOption[] // 选项列表，已按乱序排列；作答时提交选项标识
  blankCount?: number // 填空题的空位数量
  allowAttachment?: boolean // 是否允许上传附件
  userAnswer?: string[] // 已保存的作答
  flagged: boolean // 是否标记疑难
}

/** 考场单题作答 VO */
export interface ExamPortalAnswerItemReqVO {
  id: number // 答卷试题编号
  userAnswer?: string[] // 作答：选择、判断为选项标识；填空为每个空的内容；简答的第 1 个元素为正文，其后为附件地址
  flagged?: boolean // 是否标记疑难
}

/** 考场监考通知 VO */
export interface ExamPortalAnswerNoticeRespVO {
  id: number // 事件编号
  eventType: number // 事件类型，参见 ExamEventTypeEnum 枚举；只包含警告、补时
  message?: string // 通知内容
  minutes?: number // 补时，单位：分钟
  createTime: Date // 发送时间
}

/** 答卷详情的大题 */
export interface ExamPortalAnswerDetailSectionRespVO {
  key: string // 大题标识
  title: string // 大题标题
  score?: number // 得分；答案不可见时为空
  fullScore: number // 满分
}

/** 答卷详情的试题 */
export interface ExamPortalAnswerDetailQuestionRespVO {
  id: number // 答卷试题编号
  sectionKey: string // 大题标识
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  fullScore: number // 满分
  stem: string // 题干
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  options?: ExamQuestionOption[] // 选项列表，按考生看到的顺序
  userAnswer?: string[] // 作答
  finalScore?: number // 得分；答案不可见时为空
  result?: number // 判分结果，参见 ExamAnswerResultEnum 枚举；答案不可见时为空
  scoreRemark?: string // 判分说明；答案不可见时为空
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案；答案不可见时为空
  analysis?: string // 答案解析；答案不可见时为空
  markRemark?: string // 阅卷评语；答案不可见时为空
}

/** 开考 */
export const startAnswer = async (data: ExamPortalAnswerStartReqVO) => {
  return await request.post<number>({ url: '/exam/portal/answer/start', data })
}

/** 进入考场 */
export const enterAnswer = async (data: ExamPortalAnswerEnterReqVO) => {
  return await request.post<ExamPortalAnswerEnterRespVO>({
    url: '/exam/portal/answer/enter',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 保存作答 */
export const saveAnswerList = async (data: ExamPortalAnswerSaveReqVO) => {
  return await request.put<ExamPortalAnswerStateRespVO>({
    url: '/exam/portal/answer/save-answer-list',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 考场心跳 */
export const heartbeat = async (data: ExamPortalAnswerBaseReqVO) => {
  return await request.put<ExamPortalAnswerStateRespVO>({
    url: '/exam/portal/answer/heartbeat',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 上报切屏 */
export const reportSwitch = async (data: ExamPortalAnswerBaseReqVO) => {
  return await request.post<ExamPortalAnswerStateRespVO>({
    url: '/exam/portal/answer/report-switch',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 播放听力音频，记录 1 次播放 */
export const playPortalAnswerAudio = async (data: ExamPortalAnswerPlayAudioReqVO) => {
  return await request.post<ExamPortalAnswerPlayAudioRespVO>({
    url: '/exam/portal/answer/play-audio',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 交卷 */
export const submitAnswer = async (data: ExamPortalAnswerBaseReqVO) => {
  return await request.post<ExamPortalAnswerStateRespVO>({
    url: '/exam/portal/answer/submit',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 查询我的历史答卷分页 */
export const getAnswerPage = async (params: PageParam) => {
  return await request.get<PageResult<ExamPortalAnswerRespVO>>({
    url: '/exam/portal/answer/page',
    params
  })
}

/** 查询我的答卷详情 */
export const getAnswerDetail = async (id: number) => {
  return await request.get<ExamPortalAnswerDetailRespVO>({
    url: '/exam/portal/answer/get-detail?id=' + id
  })
}
