import type { SurveyOption, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { getProp, isAnswerable, SURVEY_SHUFFLE_OPTION_TYPES } from './question'

/** 随机数函数，取值范围为 [0, 1) */
type SurveyRandom = () => number

/** 生成乱序种子 */
export function createShuffleSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff)
}

/** 创建 Mulberry32 伪随机数函数，种子相同时序列相同 */
function createRandom(seed: number): SurveyRandom {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000
  }
}

/** Fisher-Yates 洗牌，返回新数组 */
function shuffleList<T>(list: T[], random: SurveyRandom): T[] {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const index = Math.floor(random() * (i + 1))
    ;[result[i], result[index]] = [result[index], result[i]]
  }
  return result
}

/** 选项乱序，可填写补充文本的「其他」项固定在末尾 */
function shuffleOptions(options: SurveyOption[], random: SurveyRandom): SurveyOption[] {
  const others = options.filter((option) => option.other)
  const normals = options.filter((option) => !option.other)
  return [...shuffleList(normals, random), ...others]
}

/** 按题目设置乱序选项，子表单的子题同样处理；不需要乱序时返回原题目 */
function shuffleQuestionOptions(question: SurveyQuestion, random: SurveyRandom): SurveyQuestion {
  if (question.children?.length) {
    return {
      ...question,
      children: question.children.map((child) => shuffleQuestionOptions(child, random))
    }
  }
  if (
    getProp(question, 'shuffleOptions') !== true ||
    !SURVEY_SHUFFLE_OPTION_TYPES.includes(question.type) ||
    !question.options ||
    question.options.length <= 1
  ) {
    return question
  }
  return {
    ...question,
    options: shuffleOptions(question.options, random)
  }
}

/** 题目乱序：分页符与图文说明的位置不变，只在它们之间的连续题目内乱序 */
function shuffleQuestions(questions: SurveyQuestion[], random: SurveyRandom): SurveyQuestion[] {
  const result: SurveyQuestion[] = []
  let segment: SurveyQuestion[] = []
  for (const question of questions) {
    if (isAnswerable(question.type)) {
      segment.push(question)
      continue
    }
    result.push(...shuffleList(segment, random), question)
    segment = []
  }
  return [...result, ...shuffleList(segment, random)]
}

/**
 * 按问卷设置乱序题目与选项，仅用于展示
 *
 * 逻辑求值与答案清洗依赖原题序，须使用原问卷内容
 *
 * @param schema 问卷内容，不会被修改
 * @param seed 乱序种子，相同时结果相同
 */
export function shuffleSchema(schema: SurveySchema, seed: number): SurveySchema {
  const random = createRandom(seed)
  const questions = schema.questions.map((question) => shuffleQuestionOptions(question, random))
  return {
    ...schema,
    questions:
      schema.style?.shuffleQuestions === true ? shuffleQuestions(questions, random) : questions
  }
}
