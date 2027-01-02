import type { SurveyOption, SurveyOptionHttp, SurveyQuestion } from '@/api/survey/types'

import { isEqual } from '@/utils'
import { SurveyOptionSourceEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import { isUrl } from '@/utils/validator'

import { createSurveyKey, isDynamicOption } from '../../schema'

export const MAX_HTTP_HEADER_COUNT = 10 // 外部接口的请求头个数上限

const DEFAULT_LABEL_FIELD = 'label'
const DEFAULT_VALUE_FIELD = 'value'
const DEFAULT_CHILDREN_FIELD = 'children'
const HEADER_NAME_PATTERN = /^[\w!#$%&'*+.^`|~-]+$/

/** 外部接口的表单 */
export interface OptionHttpForm {
  url: string // 接口地址
  dataPath: string // 选项数组的路径
  labelField: string // 文案字段
  valueField: string // 值字段
  childrenField?: string // 下级字段，只有级联题需要填写
  headers: { id: string; name: string; value: string }[] // 请求头，id 仅用作列表标识
}

/** 获取题目生效的选项来源 */
export function getOptionSource(question: SurveyQuestion): string {
  return (isDynamicOption(question) && question.optionSource) || SurveyOptionSourceEnum.STATIC
}

/** 两题的选项来源是否相同；请求头只用于鉴权，不影响选项的含义 */
export function isSameOptionSource(a: SurveyQuestion, b: SurveyQuestion): boolean {
  const source = getOptionSource(a)
  if (source !== getOptionSource(b)) {
    return false
  }
  switch (source) {
    case SurveyOptionSourceEnum.DICT:
      return a.optionDictType === b.optionDictType
    case SurveyOptionSourceEnum.HTTP: {
      const [left, right] = [a, b].map((question) => ({
        ...toOptionHttp(toOptionHttpForm(question)),
        headers: undefined
      }))
      return isEqual(left, right)
    }
    default:
      return true
  }
}

/** 两份选项的 Key、文案与顺序是否相同 */
export function isSameOptions(a?: SurveyOption[] | null, b?: SurveyOption[] | null): boolean {
  const left = a ?? []
  const right = b ?? []
  return (
    left.length === right.length &&
    left.every(({ key, label }, index) => key === right[index].key && label === right[index].label)
  )
}

/** 题目的外部接口配置转为表单 */
export function toOptionHttpForm(question: SurveyQuestion): OptionHttpForm {
  const { optionHttp: http, type } = question
  return {
    url: http?.url ?? '',
    dataPath: http?.dataPath ?? '',
    labelField: http?.labelField || DEFAULT_LABEL_FIELD,
    valueField: http?.valueField || DEFAULT_VALUE_FIELD,
    childrenField:
      type === SurveyQuestionTypeEnum.CASCADER
        ? http?.childrenField || DEFAULT_CHILDREN_FIELD
        : undefined,
    headers: Object.entries(http?.headers ?? {}).map(([name, value]) => ({
      id: createSurveyKey('h_'),
      name,
      value
    }))
  }
}

/** 表单转为外部接口配置，没有填写的可选项不保存 */
export function toOptionHttp(form: OptionHttpForm): SurveyOptionHttp {
  const { childrenField, dataPath, headers, labelField, url, valueField } = form
  const http: SurveyOptionHttp = { url, labelField, valueField }
  if (dataPath) {
    http.dataPath = dataPath
  }
  if (childrenField) {
    http.childrenField = childrenField
  }
  if (headers.length > 0) {
    http.headers = Object.fromEntries(headers.map(({ name, value }) => [name, value]))
  }
  return http
}

/** 校验外部接口表单，返回首个错误提示，通过时返回空串 */
export function getOptionHttpError(form: OptionHttpForm): string {
  if (!form.url) {
    return '接口地址不能为空'
  }
  if (!isUrl(form.url)) {
    return '请输入 http 或 https 地址'
  }
  if (!form.labelField.trim() || !form.valueField.trim()) {
    return '文案字段和值字段不能为空'
  }
  if (form.childrenField !== undefined && !form.childrenField.trim()) {
    return '下级字段不能为空'
  }
  const names = form.headers.map(({ name }) => name.toLowerCase())
  if (names.some((name) => !HEADER_NAME_PATTERN.test(name))) {
    return '请求头名称不能为空，且只能使用字母、数字和连接符等字符'
  }
  return new Set(names).size < names.length ? '请求头名称不能重复' : ''
}
