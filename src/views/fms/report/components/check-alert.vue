<template>
  <el-alert
    v-if="result"
    class="!mb-12px [&_.el-alert__content]:w-full"
    :closable="false"
    :type="passed ? 'success' : 'warning'"
    show-icon
  >
    <template #title>{{ passed ? `${reportName}检查通过` : `${reportName}检查发现问题` }}</template>
    <div v-if="!passed" class="mt-6px flex flex-col gap-6px">
      <div v-if="result.balanced === false && reportType !== FMS_REPORT_TYPE.INCOME_STATEMENT">
        资产负债表不平衡：年初差额
        {{ formatCheckAmount(result.openingDifferenceAmount) }}，期末差额
        {{ formatCheckAmount(result.closingDifferenceAmount) }}
        <el-button
          v-if="reportType === FMS_REPORT_TYPE.CASH_FLOW_STATEMENT"
          link
          type="primary"
          @click="router.push('/fms/report/balance-sheet')"
        >
          查看资产负债表
        </el-button>
      </div>
      <div v-if="result.balanced === false && reportType === FMS_REPORT_TYPE.INCOME_STATEMENT">
        净利润与未分配利润变动不一致，勾稽差额
        {{ formatCheckAmount(result.differenceAmount) }}
        <el-button link type="primary" @click="router.push('/fms/report/balance-sheet')">
          查看资产负债表
        </el-button>
      </div>
      <div v-if="result.initialBalanceBalanced === false">
        初始余额试算不平衡
        <el-button link type="primary" @click="router.push('/fms/config/initial-balance')">
          处理初始余额
        </el-button>
      </div>
      <div v-if="result.profitLossTransferred === false">
        查询期间存在尚未结转的损益余额
        <el-button link type="primary" @click="router.push('/fms/closing/period')">
          前往结转损益
        </el-button>
      </div>
      <div v-if="result.unmappedSubjects.length">
        {{ result.unmappedSubjects.length }} 个一级科目尚未纳入报表公式：
        {{ unmappedSubjectText }}
        <el-button
          v-if="reportType === FMS_REPORT_TYPE.CASH_FLOW_STATEMENT"
          link
          type="primary"
          @click="router.push('/fms/report/balance-sheet')"
        >
          查看报表公式
        </el-button>
        <span v-else>，请编辑当前报表公式</span>
      </div>
    </div>
  </el-alert>
</template>

<script lang="ts" setup>
import type { FmsBalanceSheetCheckRespVO } from '@/api/fms/report/balance-sheet'
import type { FmsCashFlowCheckRespVO } from '@/api/fms/report/cash-flow-statement'
import type { FmsIncomeStatementCheckRespVO } from '@/api/fms/report/income-statement'
import { FMS_REPORT_TYPE } from '@/views/fms/utils/constants'
import { formatMoney } from '@/views/fms/utils/format'

defineOptions({ name: 'FmsReportCheckAlert' })

/** 各报表检查结果的并集，页面按自身报表类型传入对应 VO */
interface FmsReportCheckResult
  extends FmsBalanceSheetCheckRespVO, FmsIncomeStatementCheckRespVO, FmsCashFlowCheckRespVO {}

const props = defineProps<{
  result?: FmsReportCheckResult
  reportType: number // 报表类型，值为 FMS_REPORT_TYPE
}>()

const router = useRouter()

/** 报表名称 */
const reportName = computed(() => {
  if (props.reportType === FMS_REPORT_TYPE.INCOME_STATEMENT) return '利润表'
  if (props.reportType === FMS_REPORT_TYPE.CASH_FLOW_STATEMENT) return '现金流量表'
  return '资产负债表'
})
/** 检查是否全部通过 */
const passed = computed(() => {
  if (!props.result) return false
  if (props.reportType === FMS_REPORT_TYPE.CASH_FLOW_STATEMENT) {
    return props.result.balanceSheetReady === true
  }
  return (
    props.result.balanced === true &&
    !props.result.unmappedSubjects?.length &&
    (props.reportType === FMS_REPORT_TYPE.INCOME_STATEMENT ||
      (props.result.initialBalanceBalanced === true && props.result.profitLossTransferred === true))
  )
})
/** 未映射科目摘要，最多展示前 5 个 */
const unmappedSubjectText = computed(() => {
  const subjects = props.result?.unmappedSubjects || []
  const text = subjects
    .slice(0, 5)
    .map((subject) => `${subject.code} ${subject.name}`)
    .join('、')
  return subjects.length > 5 ? `${text} 等` : text
})

/** 格式化差额绝对值 */
function formatCheckAmount(amount?: number) {
  return formatMoney(Math.abs(Number(amount || 0))) || '0.00'
}
</script>
