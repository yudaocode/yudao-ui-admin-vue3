import { EventStreamContentType, fetchEventSource } from '@microsoft/fetch-event-source'

import request from '@/config/axios'
import { config } from '@/config/axios/config'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'

/** 考试试题新增/修改 Request VO */
export interface ExamQuestionSaveReqVO {
  id?: number // 编号
  bankId: number // 题库编号
  knowledgeId?: number // 知识点编号，0 表示未关联
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  stem: string // 题干，填空题用 ___ 表示空位
  options?: ExamQuestionOption[] // 选项列表，用于单选、多选
  standardAnswer: ExamQuestionStandardAnswer // 标准答案
  scoreRule?: ExamScoreRule // 判分规则
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  analysis?: string // 答案解析
  allowAttachment?: boolean // 是否允许上传附件，用于简答
  defaultScore: number // 默认分值
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 考试试题批量更新状态 Request VO */
export interface ExamQuestionUpdateStatusReqVO {
  ids: number[] // 试题编号列表
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 考试试题移动题库 Request VO */
export interface ExamQuestionUpdateBankReqVO {
  ids: number[] // 试题编号列表
  bankId: number // 目标题库编号
}

/** 考试试题 Response VO */
export interface ExamQuestionRespVO {
  id: number // 编号
  bankId: number // 题库编号
  bankName?: string // 题库名称
  knowledgeId?: number // 知识点编号
  knowledgeName?: string // 知识点名称
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  stem?: string // 题干，列表中不返回
  stemText?: string // 题干的纯文本摘要
  options?: ExamQuestionOption[] // 选项列表，列表中不返回
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案，列表中不返回
  scoreRule?: ExamScoreRule // 判分规则
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  analysis?: string // 答案解析，列表中不返回
  autoMark: boolean // 是否自动判分
  allowAttachment: boolean // 是否允许上传附件
  defaultScore: number // 默认分值
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 考试试题统计 Response VO */
export interface ExamQuestionStatRespVO {
  paperCount: number // 使用该试题的试卷数
  answerCount: number // 已判分的作答人次
  rightCount: number // 正确人次
  partialCount: number // 部分正确人次
  wrongUserCount: number // 错题本收录人数
}

/** 考试试题分页 Request VO */
export interface ExamQuestionPageReqVO extends PageParam {
  bankId?: number // 题库编号
  stem?: string // 题干关键字
  type?: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty?: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  knowledgeId?: number // 知识点编号，包含它的全部下级
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 考试试题文本导入 Request VO */
export interface ExamQuestionTextImportReqVO {
  bankId: number // 题库编号
  text: string // 试题文本
  skipDuplicate?: boolean // 是否跳过疑似重复的试题
}

/** 考试试题导入 Response VO */
export interface ExamQuestionImportRespVO {
  items: ExamQuestionImportItemRespVO[] // 预检明细列表
  validCount: number // 通过数，包含疑似重复
  duplicateCount: number // 疑似重复数
  errorCount: number // 错误数
  importCount: number // 实际导入数，预检时为 0
}

/** 试题选项 */
export interface ExamQuestionOption {
  key?: string // 选项标识，例如 A、B；判断题固定为 TRUE、FALSE
  content?: string // 选项内容
}

/** 试题标准答案 */
export interface ExamQuestionStandardAnswer {
  values?: string[] // 正确选项标识列表，用于单选、多选、判断
  blanks?: string[][] // 每个空的可接受答案列表，用于填空
  text?: string // 参考答案，用于简答
  keywords?: string[] // 得分关键词，用于简答的关键词初评；多个同义词用 | 分隔
}

/** 试题判分规则 */
export interface ExamScoreRule {
  partialScoreMode?: number // 多选题漏选判分方式，参见 ExamPartialScoreModeEnum 枚举
  blankOrdered?: boolean // 填空题是否要求按空位顺序匹配
  ignoreCase?: boolean // 是否忽略大小写
  blankContain?: boolean // 填空题是否按包含匹配
  blankWeights?: number[] // 填空题各空的权重，与空位一一对应，为空表示均分
  keywordAutoScore?: boolean // 简答题是否按关键词初评
  keywordWeights?: number[] // 简答题各得分点的权重，与关键词一一对应，为空表示均分
}

/** 试题多媒体配置 */
export interface ExamQuestionMediaConfig {
  audioUrl?: string // 题干音频地址
  audioPlayLimit?: number // 考场听力最大播放次数，为空表示不限制
  videoUrl?: string // 题干视频地址
}

/** 考试试题导入预检明细 Response VO */
export interface ExamQuestionImportItemRespVO {
  startLine: number // 起始行号，从 1 开始
  endLine: number // 结束行号
  knowledgeName?: string // 知识点名称
  question: ExamQuestionSaveReqVO // 解析出的试题
  duplicate: boolean // 是否疑似重复
  errors: string[] // 错误列表，为空表示通过
}

/** 考试试题 AI 出题 Request VO */
export interface ExamQuestionAiGenerateReqVO {
  topic: string // 出题主题、知识点或背景材料
  type?: number // 题型，参见 ExamQuestionTypeEnum 枚举；为空时综合出题
  difficulty?: number // 难度，参见 ExamQuestionDifficultyEnum 枚举；为空时不限
  count: number // 生成题数
  requirement?: string // 额外要求
}

/** 考试试题 AI 生成解析 Request VO */
export interface ExamQuestionAiAnalysisReqVO {
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  stem: string // 题干的纯文本
  options?: ExamQuestionOption[] // 选项列表，用于单选、多选
  standardAnswerText?: string // 标准答案的文本摘要
}

/** 试题 AI 流式生成的回调 */
export interface ExamQuestionAiStreamCallbacks {
  onMessage: (text: string) => void // 收到增量文本
  onError: (msg: string) => void // 生成失败；主动停止时不触发
  ctrl: AbortController // 用于停止生成
}

/** 新增试题 */
export const createQuestion = async (data: ExamQuestionSaveReqVO) => {
  return await request.post<number>({ url: '/exam/question/create', data })
}

/** 更新试题 */
export const updateQuestion = async (data: ExamQuestionSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/question/update', data })
}

/** 批量更新试题状态 */
export const updateQuestionStatusList = async (data: ExamQuestionUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/exam/question/update-status-list', data })
}

/** 批量移动试题到其它题库 */
export const updateQuestionBankList = async (data: ExamQuestionUpdateBankReqVO) => {
  return await request.put<boolean>({ url: '/exam/question/update-bank-list', data })
}

/** 删除试题 */
export const deleteQuestion = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/question/delete?id=' + id })
}

/** 查询试题 */
export const getQuestion = async (id: number) => {
  return await request.get<ExamQuestionRespVO | null>({ url: '/exam/question/get?id=' + id })
}

/** 查询试题的使用与作答统计 */
export const getQuestionStat = async (id: number) => {
  return await request.get<ExamQuestionStatRespVO>({ url: '/exam/question/get-stat?id=' + id })
}

/** 查询试题分页 */
export const getQuestionPage = async (params: ExamQuestionPageReqVO) => {
  return await request.get<PageResult<ExamQuestionRespVO>>({ url: '/exam/question/page', params })
}

/** 导出试题 Excel */
export const exportQuestion = async (params: ExamQuestionPageReqVO) => {
  return await request.download<Blob>({ url: '/exam/question/export-excel', params })
}

/** 预检文本中的试题 */
export const parseQuestionText = async (data: ExamQuestionTextImportReqVO) => {
  return await request.post<ExamQuestionImportRespVO>({ url: '/exam/question/parse-text', data })
}

/** 导入文本中的试题 */
export const importQuestionText = async (data: ExamQuestionTextImportReqVO) => {
  return await request.post<ExamQuestionImportRespVO>({ url: '/exam/question/import-text', data })
}

/** 查询试题导入模板 */
export const getImportTemplate = async () => {
  return await request.download<Blob>({ url: '/exam/question/get-import-template' })
}

/** 预检 Excel 中的试题 */
export const parseQuestionExcel = async (data: FormData) => {
  return await request.upload<{ data: ExamQuestionImportRespVO }>({
    url: '/exam/question/parse-excel',
    data
  })
}

/** 导入 Excel 中的试题 */
export const importQuestionExcel = async (data: FormData) => {
  return await request.upload<{ data: ExamQuestionImportRespVO }>({
    url: '/exam/question/import',
    data
  })
}

/** 查询 AI 生成是否可用 */
export const getQuestionAiEnabled = async () => {
  return await request.get<boolean>({ url: '/exam/question/ai-enabled' })
}

/** 构建流式请求头：携带登录令牌与租户编号 */
const buildStreamHeaders = () => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`
  }
  if (import.meta.env.VITE_APP_TENANT_ENABLE === 'true') {
    const tenantId = getTenantId()
    if (tenantId) {
      headers['tenant-id'] = String(tenantId)
    }
    const visitTenantId = getVisitTenantId()
    if (visitTenantId) {
      headers['visit-tenant-id'] = String(visitTenantId)
    }
  }
  return headers
}

/** 发起 AI 流式生成；完成、失败、主动停止后都正常结束，不自动重试 */
const streamAiText = async (
  url: string,
  data: ExamQuestionAiAnalysisReqVO | ExamQuestionAiGenerateReqVO,
  { onMessage, onError, ctrl }: ExamQuestionAiStreamCallbacks
) => {
  const defaultMessage = 'AI 生成失败，请稍后重试'
  let received = false // 是否收到过文本
  try {
    await fetchEventSource(`${config.base_url}${url}`, {
      method: 'post',
      headers: buildStreamHeaders(),
      openWhenHidden: true,
      body: JSON.stringify(data),
      signal: ctrl.signal,
      onopen: async (response) => {
        if (response.headers.get('content-type')?.startsWith(EventStreamContentType)) {
          return
        }
        // 参数校验、权限等错误返回的是 JSON，不是事件流
        const result = await response.json().catch(() => undefined)
        throw new Error(result?.msg || defaultMessage)
      },
      onmessage: (event) => {
        const { code, data, msg } = JSON.parse(event.data)
        if (code !== 0) {
          throw new Error(msg || defaultMessage)
        }
        received = true
        onMessage(data)
      },
      onclose: () => {
        if (!received) {
          throw new Error('AI 没有返回内容，请稍后重试')
        }
      },
      onerror: (error) => {
        // 需要抛出异常，禁止重试
        throw error
      }
    })
  } catch (error: any) {
    // 网络异常为 TypeError，内容是英文，使用默认提示
    onError(error instanceof TypeError ? defaultMessage : error.message)
  }
}

/** AI 出题（流式） */
export const streamAiGenerateQuestions = async (
  data: ExamQuestionAiGenerateReqVO,
  callbacks: ExamQuestionAiStreamCallbacks
) => {
  await streamAiText('/exam/question/ai-generate-stream', data, callbacks)
}

/** AI 生成答案解析（流式） */
export const streamAiGenerateAnalysis = async (
  data: ExamQuestionAiAnalysisReqVO,
  callbacks: ExamQuestionAiStreamCallbacks
) => {
  await streamAiText('/exam/question/ai-analysis-stream', data, callbacks)
}
