/**
 * 数据字典工具类
 */
import type { ElementPlusInfoType } from '@/types/elementPlus'
import { useDictStoreWithOut } from '@/store/modules/dict'

const dictStore = useDictStoreWithOut()

/** 字典数据 */
export interface DictDataType {
  dictType?: string
  label: string
  value: string | number | boolean
  colorType: ElementPlusInfoType | ''
  cssClass: string
}

export interface NumberDictDataType extends DictDataType {
  value: number
}

export interface StringDictDataType extends DictDataType {
  value: string
}

export interface BooleanDictDataType extends DictDataType {
  value: boolean
}

/** 获得字典缓存中 dictType 对应的字典数据 */
function getDictItems(dictType: string): DictDataType[] {
  return dictStore.getDictByType(dictType) || []
}

/**
 * 将字典数据转换成选项，保留 colorType、cssClass
 * why 需要转换值类型：避免 IDEA 在 v-for="dict in getIntDictOptions(...)" 时，el-option 的 key 会告警
 *
 * @param dictType 字典类型
 * @param convert 字典值的转换方法
 * @returns 字典选项
 */
function toDictOptions<T extends boolean | number | string>(
  dictType: string,
  convert: (value: DictDataType['value']) => T
): Array<DictDataType & { value: T }> {
  return getDictItems(dictType).map((dict) => ({ ...dict, value: convert(dict.value) }))
}

/**
 * 获取 number 类型的字典选项，用于 select、radio 等
 *
 * @param dictType 字典类型
 * @returns 字典选项
 */
export function getIntDictOptions(dictType: string): NumberDictDataType[] {
  return toDictOptions(dictType, (value) => parseInt(value + ''))
}

/**
 * 获取 string 类型的字典选项，用于 select、radio 等
 *
 * @param dictType 字典类型
 * @returns 字典选项
 */
export function getStringDictOptions(dictType: string): StringDictDataType[] {
  return toDictOptions(dictType, (value) => value + '')
}

/**
 * 获取 boolean 类型的字典选项，用于 select、radio 等
 *
 * @param dictType 字典类型
 * @returns 字典选项
 */
export function getBoolDictOptions(dictType: string): BooleanDictDataType[] {
  return toDictOptions(dictType, (value) => value + '' === 'true')
}

/**
 * 获取字典选项，用于值类型由参数决定的场景
 * 值类型固定时使用 getIntDictOptions、getStringDictOptions、getBoolDictOptions
 *
 * @param dictType 字典类型
 * @param valueType 字典值类型，默认 string 类型
 * @returns 字典选项
 */
export function getDictOptions(dictType: string, valueType: 'boolean'): BooleanDictDataType[]
export function getDictOptions(dictType: string, valueType: 'number'): NumberDictDataType[]
export function getDictOptions(dictType: string, valueType?: 'string'): StringDictDataType[]
export function getDictOptions(
  dictType: string,
  valueType: 'boolean' | 'number' | 'string'
): DictDataType[]
export function getDictOptions(
  dictType: string,
  valueType: 'boolean' | 'number' | 'string' = 'string'
): DictDataType[] {
  switch (valueType) {
    case 'boolean':
      return getBoolDictOptions(dictType)
    case 'number':
      return getIntDictOptions(dictType)
    default:
      return getStringDictOptions(dictType)
  }
}

/**
 * 获取字典对象
 *
 * @param dictType 字典类型
 * @param value 字典值
 * @returns 字典对象，没有匹配时为 null
 */
export function getDictObj(dictType: string, value: any): DictDataType | null {
  // 值为空时直接返回，避免匹配到 'undefined'、'null'
  if (value === undefined || value === null) {
    return null
  }
  return getDictItems(dictType).find((dict) => String(dict.value) === String(value)) ?? null
}

/**
 * 获取字典标签
 *
 * @param dictType 字典类型
 * @param value 字典值
 * @returns 字典标签，没有匹配时为空串
 */
export function getDictLabel(dictType: string, value: any): string {
  return getDictObj(dictType, value)?.label ?? ''
}
