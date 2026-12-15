import type { CouponPageItemRespVO } from '@/api/mall/promotion/coupon/coupon'
import type { CouponTemplateRespVO } from '@/api/mall/promotion/coupon/coupon-template'

import { formatFenToYuan } from '@/utils'
import { CouponTemplateValidityTypeEnum, PromotionDiscountTypeEnum } from '@/utils/constants'
import { formatDateRangeText } from '@/utils/date'

/** 格式化【优惠金额/折扣】 */
export function discountFormat(row: CouponTemplateRespVO | CouponPageItemRespVO) {
  if (row.discountType === PromotionDiscountTypeEnum.PRICE.type) {
    return `￥${formatFenToYuan(row.discountPrice)}`
  }
  if (row.discountType === PromotionDiscountTypeEnum.PERCENT.type) {
    return `${row.discountPercent}%`
  }
  return '未知【' + row.discountType + '】'
}

/** 格式化【领取上限】 */
export function takeLimitCountFormat(row: CouponTemplateRespVO) {
  if (row.takeLimitCount) {
    if (row.takeLimitCount === -1) {
      return '无领取限制'
    }
    return `${row.takeLimitCount} 张/人`
  } else {
    return ' '
  }
}

/** 格式化【有效期限】 */
export function validityTypeFormat(row: CouponTemplateRespVO) {
  if (row.validityType === CouponTemplateValidityTypeEnum.DATE.type) {
    return formatDateRangeText(row.validStartTime, row.validEndTime, 'YYYY-MM-DD HH:mm:ss')
  }
  if (row.validityType === CouponTemplateValidityTypeEnum.TERM.type) {
    return `领取后第 ${row.fixedStartTerm} - ${row.fixedEndTerm} 天内可用`
  }
  return '未知【' + row.validityType + '】'
}

/** 格式化【发放数量】 */
export function totalCountFormat(row: CouponTemplateRespVO) {
  if (row.totalCount === -1) {
    return '不限制'
  }
  return `${row.totalCount}`
}

/** 格式化【剩余数量】 */
export function remainedCountFormat(row: CouponTemplateRespVO) {
  if (row.totalCount === -1) {
    return '不限制'
  }
  return `${row.totalCount - row.takeCount}`
}

/** 格式化【最低消费】 */
export function usePriceFormat(row: CouponTemplateRespVO) {
  return `￥${formatFenToYuan(row.usePrice)}`
}
