import type {
  ExamQuestionOption,
  ExamQuestionStandardAnswer,
  ExamScoreRule
} from '@/api/exam/question'

import request from '@/config/axios'

/** 考试试卷新增/修改 Request VO */
export interface ExamPaperSaveReqVO {
  id?: number // 编号
  name: string // 试卷名称
  categoryId?: number // 分类编号，0 表示未分类
  suggestMinutes: number // 建议作答时长，单位：分钟
  remark?: string // 试卷说明
}

/** 考试试卷组卷保存 Request VO */
export interface ExamPaperComposeSaveReqVO {
  id: number // 试卷编号
  version: number // 乐观锁版本号
  sections: ExamPaperComposeSaveSectionReqVO[] // 大题列表
  rules: ExamPaperComposeSaveRuleReqVO[] // 抽题规则列表
  questions: ExamPaperComposeSaveQuestionReqVO[] // 固定试题列表
}

/** 考试试卷复制 Response VO */
export interface ExamPaperCopyRespVO {
  id: number // 新试卷编号
  invalidQuestionIds: number[] // 已停用或已删除的试题编号列表，需要在组卷时替换
}

/** 考试试卷 Response VO */
export interface ExamPaperRespVO {
  id: number // 编号
  name: string // 试卷名称
  categoryId?: number // 分类编号，0 表示未分类
  categoryName?: string // 分类名称
  mode: number // 组卷模式，参见 ExamPaperModeEnum 枚举
  totalScore: number // 总分
  objectiveScore: number // 自动判分的满分；小于总分时需要人工阅卷
  questionCount: number // 总题数
  suggestMinutes: number // 建议作答时长，单位：分钟
  status: number // 状态，参见 ExamPaperStatusEnum 枚举
  publishTime?: Date // 发布时间
  examCount?: number // 使用该试卷的考试数
  version: number // 乐观锁版本号
  remark?: string // 试卷说明
  createTime: Date // 创建时间
}

/** 考试试卷组卷信息 Response VO */
export interface ExamPaperComposeRespVO {
  paper: ExamPaperRespVO // 试卷信息
  sections: ExamPaperSection[] // 大题列表
  rules: ExamPaperComposeRuleRespVO[] // 抽题规则列表
  questions: ExamPaperComposeQuestionRespVO[] // 固定试题列表
}

/** 考试试卷分页 Request VO */
export interface ExamPaperPageReqVO extends PageParam {
  name?: string // 试卷名称
  categoryId?: number // 分类编号，包含它的全部下级
  mode?: number // 组卷模式，参见 ExamPaperModeEnum 枚举
  status?: number // 状态，参见 ExamPaperStatusEnum 枚举
}

/** 考试试卷抽题余量试算 Request VO */
export interface ExamPaperRuleStockReqVO {
  rules: ExamPaperComposeSaveRuleReqVO[] // 抽题规则列表
  questionIds?: number[] // 固定试题编号列表，不参与随机抽题
}

/** 考试试卷抽题余量 Response VO */
export interface ExamPaperRuleStockRespVO {
  totalCount: number // 符合规则的启用试题数
  availableCount: number // 扣除固定题、其它重叠规则后的可用数
  enough: boolean // 是否充足
}

/** 考试试卷预览 Response VO */
export interface ExamPaperPreviewRespVO {
  id: number // 试卷编号
  name: string // 试卷名称
  status: number // 状态，参见 ExamPaperStatusEnum 枚举
  remark?: string // 试卷说明
  seed: number // 抽题种子，相同种子的试题相同
  totalScore: number // 总分
  suggestMinutes: number // 建议作答时长，单位：分钟
  sections: ExamPaperPreviewSectionRespVO[] // 大题列表
}

/** 大题 */
export interface ExamPaperComposeSaveSectionReqVO {
  key: string // 大题标识，试卷内唯一
  title: string // 大题标题
  mode: number // 出题方式，参见 ExamPaperModeEnum 枚举；只支持固定、随机
}

/** 抽题规则 */
export interface ExamPaperComposeSaveRuleReqVO {
  sectionKey: string // 大题标识
  bankId: number // 题库编号
  knowledgeId?: number // 知识点编号，0 表示不限
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty?: number // 难度，参见 ExamQuestionDifficultyEnum 枚举；0 表示不限
  questionCount: number // 抽题数
  score: number // 每题分值
}

/** 固定试题 */
export interface ExamPaperComposeSaveQuestionReqVO {
  sectionKey: string // 大题标识
  questionId: number // 试题编号
  score: number // 分值
  scoreRule?: ExamScoreRule // 覆写的判分规则，为空表示使用试题的规则
}

/** 试卷大题 */
export interface ExamPaperSection {
  key?: string // 大题标识，试卷内唯一
  title?: string // 大题标题
  mode?: number // 出题方式：固定、随机
  sort?: number // 显示顺序
}

/** 抽题规则 */
export interface ExamPaperComposeRuleRespVO {
  id: number // 规则编号
  sectionKey: string // 大题标识
  bankId: number // 题库编号
  bankName?: string // 题库名称
  knowledgeId?: number // 知识点编号，0 表示不限
  knowledgeName?: string // 知识点名称
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty?: number // 难度，参见 ExamQuestionDifficultyEnum 枚举；0 表示不限
  questionCount: number // 抽题数
  score: number // 每题分值
}

/** 固定试题 */
export interface ExamPaperComposeQuestionRespVO {
  sectionKey: string // 大题标识
  questionId: number // 试题编号
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty?: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  stemText?: string // 题干的纯文本摘要
  score: number // 分值
  scoreRule?: ExamScoreRule // 覆写的判分规则，为空表示使用试题的规则
  defaultScoreRule?: ExamScoreRule // 试题的判分规则
  valid: boolean // 试题是否有效；已删除或停用时为 false
}

/** 大题 */
export interface ExamPaperPreviewSectionRespVO {
  title: string // 大题标题
  questions: ExamPaperPreviewQuestionRespVO[] // 试题列表
}

/** 试题 */
export interface ExamPaperPreviewQuestionRespVO {
  questionId: number // 试题编号
  sort: number // 卷内序号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  score: number // 分值
  stem: string // 题干
  options?: ExamQuestionOption[] // 选项列表
  allowAttachment?: boolean // 是否允许上传附件
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案；不需要答案时为空
  scoreRule?: ExamScoreRule // 判分规则；不需要答案时为空
  analysis?: string // 答案解析；不需要答案时为空
}

/** 新增试卷 */
export const createPaper = async (data: ExamPaperSaveReqVO) => {
  return await request.post<number>({ url: '/exam/paper/create', data })
}

/** 更新试卷 */
export const updatePaper = async (data: ExamPaperSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/paper/update', data })
}

/** 更新试卷的大题、抽题规则与固定试题 */
export const updatePaperCompose = async (data: ExamPaperComposeSaveReqVO) => {
  return await request.put<number>({ url: '/exam/paper/update-compose', data })
}

/** 更新试卷状态 */
export const updatePaperStatus = async (id: number, status: number) => {
  return await request.put<boolean>({ url: '/exam/paper/update-status', data: { id, status } })
}

/** 发布试卷 */
export const publishPaper = async (id: number, version: number) => {
  return await request.put<boolean>({ url: '/exam/paper/publish', params: { id, version } })
}

/** 复制试卷 */
export const copyPaper = async (id: number) => {
  return await request.post<ExamPaperCopyRespVO>({ url: '/exam/paper/copy?id=' + id })
}

/** 删除试卷 */
export const deletePaper = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/paper/delete?id=' + id })
}

/** 查询试卷 */
export const getPaper = async (id: number) => {
  return await request.get<ExamPaperRespVO>({ url: '/exam/paper/get?id=' + id })
}

/** 查询试卷的大题、抽题规则与固定试题 */
export const getPaperCompose = async (id: number) => {
  return await request.get<ExamPaperComposeRespVO>({ url: '/exam/paper/get-compose?id=' + id })
}

/** 查询试卷分页 */
export const getPaperPage = async (params: ExamPaperPageReqVO) => {
  return await request.get<PageResult<ExamPaperRespVO>>({ url: '/exam/paper/page', params })
}

/** 查询试卷精简列表 */
export const getSimplePaperList = async () => {
  return await request.get<ExamPaperRespVO[]>({ url: '/exam/paper/simple-list' })
}

/** 查询抽题规则的可用余量 */
export const getPaperRuleStockList = async (data: ExamPaperRuleStockReqVO) => {
  return await request.post<ExamPaperRuleStockRespVO[]>({
    url: '/exam/paper/get-rule-stock-list',
    data
  })
}

/** 查询试卷使用的、已开放刷题的题库列表 */
export const getPracticeBankNameList = async (id: number) => {
  return await request.get<string[]>({ url: '/exam/paper/practice-bank-list?id=' + id })
}

/** 查询试卷预览 */
export const getPaperPreview = async (id: number, seed?: number) => {
  return await request.get<ExamPaperPreviewRespVO>({
    url: '/exam/paper/get-preview',
    params: { id, seed }
  })
}

/** 查询试卷打印数据 */
export const getPaperPrint = async (id: number, withAnswer: boolean, seed?: number) => {
  return await request.get<ExamPaperPreviewRespVO>({
    url: '/exam/paper/get-print',
    params: { id, withAnswer, seed }
  })
}
