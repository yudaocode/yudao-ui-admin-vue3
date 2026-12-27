import type { SurveyChoiceAnswer, SurveyOption } from '@/api/survey/schema'

import { asKeys, asMap, findByKey, readKey, toText } from '../../schema'

/** 读取选中的选项 Key */
export function getChoiceKeys(value: unknown): string[] {
  return asKeys(asMap(value).keys)
}

/** 读取当前有效选项中已选中的 Key；被联动隐藏的选项不占用选择数 */
export function getValidChoiceKeys(options: SurveyOption[], value: unknown): string[] {
  return getChoiceKeys(value).filter((key) => !!findByKey(options, key))
}

/** 读取选项的补充文本 */
export function getChoiceText(value: unknown, key: string): string {
  return toText(readKey(asMap(asMap(value).texts), key))
}

/** 组装选择类答案；没有选中项时返回 undefined */
export function buildChoiceAnswer(keys: string[], texts: unknown): SurveyChoiceAnswer | undefined {
  if (keys.length === 0) {
    return undefined
  }
  const data = asMap(texts)
  return Object.keys(data).length > 0 ? { keys, texts: { ...data } } : { keys }
}

/** 切换多选项，互斥项只能单独选择 */
export function toggleChoiceKey(options: SurveyOption[], keys: string[], key: string): string[] {
  if (keys.includes(key)) {
    return keys.filter((item) => item !== key)
  }
  if (findByKey(options, key)?.exclusive) {
    return [key]
  }
  return [...keys.filter((item) => !findByKey(options, item)?.exclusive), key]
}

/** 选择类答案的展示文本，补充文本接在选项之后 */
export function formatChoice(
  options: SurveyOption[],
  value: unknown,
  renderLabel: (label?: string) => string
): string {
  return getChoiceKeys(value)
    .map((key) => {
      const option = findByKey(options, key)
      const text = option?.other ? getChoiceText(value, key) : ''
      return (renderLabel(option?.label) || key) + (text ? `：${text}` : '')
    })
    .join('、')
}
