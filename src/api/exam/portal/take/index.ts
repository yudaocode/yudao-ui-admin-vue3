import type { ExamQuestionOption } from '@/api/exam/question'

import request from '@/config/axios'

/** 进入考场 Request VO */
export interface ExamTakeEnterReqVO extends ExamTakeBaseReqVO {
  force?: boolean // 其它设备正在答题时，是否确认接管
}

/** 进入考场 Response VO */
export interface ExamTakeEnterRespVO extends ExamTakeStateRespVO {
  sessionToken?: string // 会话令牌
  examinationId?: number // 考试编号
  examName?: string // 考试名称
  nickname?: string // 考生姓名
  deptName?: string // 考生部门
  fullScore?: number // 满分
  minSubmitTime?: Date // 最早交卷时间
  sections?: ExamTakeEnterSectionRespVO[] // 大题列表
  questions?: ExamTakeEnterQuestionRespVO[] // 试题列表
}

/** 考场保存作答、交卷 Request VO */
export interface ExamTakeSaveReqVO extends ExamTakeBaseReqVO {
  items?: ExamTakeAnswerItemReqVO[] // 作答列表；交卷时为还未保存的作答
}

/** 考场保存作答 Response VO */
export interface ExamTakeSaveRespVO extends ExamTakeStateRespVO {
  items?: ExamTakeSaveItemRespVO[] // 单题保存结果列表
}

/** 考场基础 Request VO */
export interface ExamTakeBaseReqVO {
  answerId: number // 答卷编号
  sessionToken?: string // 会话令牌，进入考场时返回
}

/** 考场状态 Response VO */
export interface ExamTakeStateRespVO {
  result: number // 结果，参见 ExamTakeResultEnum 枚举
  serverTime: Date // 服务器时间，用于校准倒计时
  deadlineTime?: Date // 答卷的截止时间
  switchCount?: number // 切屏次数
  maxSwitchCount?: number // 切屏上限；0 表示只记录
  notices?: ExamTakeNoticeRespVO[] // 最近的监考通知列表，按发送时间正序
}

/** 考场切屏上报 Request VO */
export interface ExamTakeSwitchReqVO extends ExamTakeSaveReqVO {
  eventType: number // 事件类型，参见 ExamEventTypeEnum 枚举；只支持切屏、失焦、退全屏
  clientEventId: string // 事件去重编号；离开与返回时使用同一个编号
  durationMs?: number // 离开时长，单位：毫秒；返回时上报
}

/** 大题 */
export interface ExamTakeEnterSectionRespVO {
  key: string // 大题标识
  title: string // 大题标题
}

/** 试题 */
export interface ExamTakeEnterQuestionRespVO {
  id: number // 答卷试题编号
  sectionKey: string // 大题标识
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  fullScore: number // 满分
  ruleText?: string // 判分说明
  stem: string // 题干
  options?: ExamQuestionOption[] // 选项列表，已按乱序排列；作答时提交选项标识
  blankCount?: number // 填空题的空位数量
  allowAttachment?: boolean // 是否允许上传附件
  userAnswer?: string[] // 已保存的作答
  revision: number // 已保存的序号
  flagged: boolean // 是否标记疑难
}

/** 考场单题作答 VO */
export interface ExamTakeAnswerItemReqVO {
  id: number // 答卷试题编号
  revision: number // 保存序号，每次修改后递增
  userAnswer?: string[] // 作答：选择、判断为选项标识；填空为每个空的内容；简答的第 1 个元素为正文，其后为附件地址
  flagged?: boolean // 是否标记疑难
}

/** 单题保存结果 */
export interface ExamTakeSaveItemRespVO {
  id: number // 答卷试题编号
  result: number // 结果，参见 ExamTakeResultEnum 枚举；只包含成功、服务端已有更新的答案
  revision: number // 服务端的保存序号
  userAnswer?: string[] // 服务端的作答；只在服务端已有更新的答案时返回
}

/** 考场监考通知 VO */
export interface ExamTakeNoticeRespVO {
  id: number // 事件编号
  eventType: number // 事件类型，参见 ExamEventTypeEnum 枚举；只包含警告、补时
  message?: string // 通知内容
  minutes?: number // 补时，单位：分钟
  createTime: Date // 发送时间
}

/** 进入考场 */
export const enterAnswer = async (data: ExamTakeEnterReqVO) => {
  return await request.post<ExamTakeEnterRespVO>({
    url: '/exam/take/enter',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 保存作答 */
export const saveAnswerList = async (data: ExamTakeSaveReqVO) => {
  return await request.put<ExamTakeSaveRespVO>({
    url: '/exam/take/save-answers',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 考场心跳 */
export const heartbeat = async (data: ExamTakeBaseReqVO) => {
  return await request.put<ExamTakeStateRespVO>({
    url: '/exam/take/heartbeat',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 上报切屏 */
export const reportSwitch = async (data: ExamTakeSwitchReqVO) => {
  return await request.post<ExamTakeStateRespVO>({
    url: '/exam/take/report-switch',
    data,
    silent: true,
    timeout: 15000
  })
}

/** 交卷 */
export const submitAnswer = async (data: ExamTakeSaveReqVO) => {
  return await request.post<ExamTakeStateRespVO>({
    url: '/exam/take/submit',
    data,
    silent: true,
    timeout: 15000
  })
}
