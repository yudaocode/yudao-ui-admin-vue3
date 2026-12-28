import { TmsMeasureTypeEnum } from '@/utils/constants'
import { formatCount } from '@/utils/number'

/** 主计量维度的单位 */
export function getMeasureUnit(measureType?: number): string {
  if (measureType === TmsMeasureTypeEnum.WEIGHT) {
    return '吨'
  }
  if (measureType === TmsMeasureTypeEnum.VOLUME) {
    return '方'
  }
  return measureType === TmsMeasureTypeEnum.COUNT ? '件' : ''
}

/** 格式化主计量，例如说：32.500 吨 */
export function formatMeasure(value: number | undefined | null, measureType?: number): string {
  if (value === undefined || value === null) {
    return '-'
  }
  const digits = measureType === TmsMeasureTypeEnum.COUNT ? 0 : 3
  return `${formatCount(value, digits)} ${getMeasureUnit(measureType)}`
}
