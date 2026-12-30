// TODO DONE @AI：为什么抽这么个类？而不是 utils？；已取消单独的 views/tms/hooks/ 目录，统一迁入 views/tms/utils/price.ts 并由 views/tms/utils/index.ts 导出，AGENTS.md 方案 B 第 9 条已约束
import type { Ref } from 'vue'

import type { TmsPriceCalculateRespVO } from '@/api/tms/order/price-agreement'

import { fenToYuan, formatFenToYuan } from '@/utils/number'

/** 金额字段，单位：元 */
type PriceAmountField = 'amount' | 'payableAmount' | 'receivableAmount'

/** 使用协议价的表单数据 */
type PriceFormData = Partial<Record<PriceAmountField, number>> & {
  priceAgreementId?: number // 命中协议编号
}

/** 协议价试算：带出命中协议和金额，改价或计价条件变化时撤回协议 */
export function usePriceCalculate(formData: Ref<PriceFormData>, amountField: PriceAmountField) {
  const calcLoading = ref(false)
  const priceFormula = ref('') // 试算命中的协议和公式

  /** 撤回命中的协议，clearAmount 为 true 时一并清空协议带出的金额 */
  function clearPrice(clearAmount = false) {
    if (clearAmount && formData.value.priceAgreementId) {
      formData.value[amountField] = undefined
    }
    formData.value.priceAgreementId = undefined
    priceFormula.value = ''
  }

  /** 试算协议价，并带出金额 */
  async function calculate(request: () => Promise<TmsPriceCalculateRespVO>) {
    clearPrice()
    calcLoading.value = true
    try {
      const price = await request()
      formData.value[amountField] = fenToYuan(price.price)
      formData.value.priceAgreementId = price.agreementId
      priceFormula.value = `命中 ${price.agreementNo}：${price.formula || formatFenToYuan(price.price)}`
    } finally {
      calcLoading.value = false
    }
  }

  return {
    calcLoading,
    priceFormula,
    calculate,
    clearPrice
  }
}
