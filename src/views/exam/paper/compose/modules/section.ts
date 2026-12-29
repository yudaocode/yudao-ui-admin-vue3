import type {
  ExamPaperComposeQuestionRespVO,
  ExamPaperComposeSaveRuleReqVO
} from '@/api/exam/paper'

import { ExamPaperModeEnum, ExamQuestionTypeEnum } from '@/utils/constants'

/** 固定试题 */
export type ComposeQuestion = Omit<ExamPaperComposeQuestionRespVO, 'sectionKey'>

/** 抽题规则 */
export type ComposeRule = Omit<ExamPaperComposeSaveRuleReqVO, 'bankId' | 'sectionKey'> & {
  bankId?: number // 题库编号；新增规则时为空，保存前必须选择
  bankName?: string // 题库名称，只读展示用
  knowledgeName?: string // 知识点名称，只读展示用
}

/** 大题：固定大题使用 questions，随机大题使用 rules */
export interface ComposeSection {
  key: string // 大题标识，创建后不变
  title: string // 大题标题
  mode: number // 出题方式，参见 ExamPaperModeEnum 枚举
  questions: ComposeQuestion[] // 固定试题列表
  rules: ComposeRule[] // 抽题规则列表
}

/** 分值求和；转换为分计算，避免浮点误差 */
export function sumScore(scores: number[]) {
  return scores.reduce((sum, score) => sum + Math.round((score || 0) * 100), 0) / 100
}

/** 大题的总分 */
export function getSectionScore(section: ComposeSection) {
  return section.mode === ExamPaperModeEnum.FIXED
    ? sumScore(section.questions.map((item) => item.score))
    : sumScore(section.rules.map((rule) => rule.score * rule.questionCount))
}

/** 大题的题数 */
export function getSectionCount(section: ComposeSection) {
  return section.mode === ExamPaperModeEnum.FIXED
    ? section.questions.length
    : section.rules.reduce((sum, rule) => sum + rule.questionCount, 0)
}

/** 新建抽题规则：默认单选题，抽 5 题、每题 2 分 */
export function createRule(): ComposeRule {
  return {
    bankId: undefined,
    knowledgeId: 0,
    questionType: ExamQuestionTypeEnum.SINGLE,
    difficulty: undefined,
    questionCount: 5,
    score: 2
  }
}
