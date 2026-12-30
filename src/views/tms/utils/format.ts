import type { TmsPriceAgreementItemRespVO } from '@/api/tms/order/price-agreement'

import { TmsMeasureTypeEnum, TmsPriceTypeEnum } from '@/utils/constants'
import { isPdf } from '@/utils/file'
import { formatCount } from '@/utils/number'

/** 证照剩余天数的说明，过期天数为负数 */
export function formatRemainDays(days?: number | null): string {
  if (days === undefined || days === null) {
    return ''
  }
  return days < 0 ? `已过期 ${-days} 天` : `剩余 ${days} 天`
}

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

/** 主计量的小数位数 */
export function getMeasurePrecision(measureType?: number): number {
  return measureType === TmsMeasureTypeEnum.COUNT ? 0 : 3
}

/** 格式化主计量，例如说：32.500 吨 */
export function formatMeasure(value: number | undefined | null, measureType?: number): string {
  if (value === undefined || value === null) {
    return ''
  }
  return `${formatCount(value, getMeasurePrecision(measureType))} ${getMeasureUnit(measureType)}`
}

/** 筛选可轮播的图片地址，PDF 另行预览 */
export function getImageUrls(urls: string[] = []): string[] {
  return urls.filter((url) => !isPdf(url))
}

/** 单价的单位 */
export function getPriceUnit(priceType?: number): string {
  if (priceType === TmsPriceTypeEnum.WEIGHT) {
    return '元/吨'
  }
  if (priceType === TmsPriceTypeEnum.VOLUME) {
    return '元/方'
  }
  return priceType === TmsPriceTypeEnum.COUNT ? '元/件' : '元/车'
}

/** 格式化阶梯区间，左闭右开；一口价没有阶梯 */
export function formatTier(
  item: Pick<TmsPriceAgreementItemRespVO, 'measureMax' | 'measureMin' | 'priceType'>
): string {
  if (item.priceType === TmsPriceTypeEnum.FIXED) {
    return ''
  }
  const max = item.measureMax == null ? '∞' : formatCount(item.measureMax)
  return `[${formatCount(item.measureMin)}, ${max})`
}
