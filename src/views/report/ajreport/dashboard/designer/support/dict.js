/**
 * 大屏设计器用到的 AJ 字典访问（数据在 dictData.js，随前端走，不进宿主字典）。
 * 替代源 components/Dictionary 与 api/dict-data 的取数。
 */
// TODO @AI：这里是不是要调整，使用系统自带的字典噢？？？
import dictData from './dictData'

/** 同步获取某个字典的全部项：[{ id, text, extend }]，字典不存在返回空数组 */
export function getDictOptions(dictType) {
  return dictData[dictType] || []
}

/** 与源 getDictList 同形：返回 { code: '200', data } */
export function getDictList(dictType) {
  return Promise.resolve({ code: '200', data: getDictOptions(dictType) })
}

/** 指定字典、指定值，返回整个字典项 { id, text, extend }，找不到返回 null */
export function getDictItemByCode(dictType, code) {
  const items = getDictOptions(dictType)
  const target = String(code)
  for (const item of items) {
    if (String(item.id) === target) return item
  }
  return null
}

/** 指定字典、指定值的文本，找不到返回空串 */
export function getDictLabelByCode(dictType, code) {
  const item = getDictItemByCode(dictType, code)
  return item ? item.text : ''
}

/** 指定字典、指定值的扩展项，没有则返回 null */
export function getDictExtendByCode(dictType, code) {
  const item = getDictItemByCode(dictType, code)
  if (!item || item.extend == null || String(item.extend).trim() === 'null') return null
  return item.extend
}

export { dictData }
