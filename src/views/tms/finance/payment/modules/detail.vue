<!-- 收付款详情弹窗 -->
<script lang="ts" setup>
import type { TmsPaymentRespVO } from '@/api/tms/finance/payment'

import { getPayment } from '@/api/tms/finance/payment'
import { DICT_TYPE, TmsPaymentStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsPaymentDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsPaymentRespVO>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getPayment(id)
    if (!data) {
      message.error('收付款单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 供父组件打开收付款详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="860px" title="收付款详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_PAYMENT_STATUS" :value="detailData.status" />
        </div>
        <ElAlert
          v-if="detailData.status === TmsPaymentStatusEnum.VOIDED"
          :closable="false"
          :title="`已作废：${detailData.voidReason}（${detailData.voidUserName || ''} ${formatDateTime(detailData.voidTime)}）`"
          class="!mb-12px"
          show-icon
          type="error"
        />
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="往来方类型">
            <DictTag :type="DICT_TYPE.TMS_PARTY_TYPE" :value="detailData.partyType" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="往来方">{{ detailData.partyName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="金额(元)">
            {{ formatFenToYuan(detailData.amount) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="收付方式">
            <DictTag :type="DICT_TYPE.TMS_PAYMENT_METHOD" :value="detailData.paymentMethod" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="收付时间">
            {{ formatDateTime(detailData.paymentTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="银行流水号">{{ detailData.bankFlowNo }}</ElDescriptionsItem>
          <ElDescriptionsItem label="录入人">{{ detailData.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="录入时间">
            {{ formatDateTime(detailData.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注" :span="2">{{ detailData.remark }}</ElDescriptionsItem>
        </ElDescriptions>
        <div class="mb-8px mt-16px font-bold">核销明细</div>
        <ElTable :data="detailData.items || []" border>
          <ElTableColumn label="对账单号 / 账期" min-width="200">
            <template #default="{ row }">
              <div>{{ row.statementNo || '对账单已删除' }}</div>
              <div v-if="row.statementNo" class="text-12px text-gray-500">
                {{ row.periodStart }} 至 {{ row.periodEnd }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="净额(元)" prop="netAmount" width="130">
            <template #default="{ row }">
              {{ formatFenToYuan(row.netAmount) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="本次核销(元)" prop="amount" width="130">
            <template #default="{ row }">
              {{ formatFenToYuan(row.amount) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="当前结算状态" prop="settlementStatus" width="130">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_STATUS" :value="row.settlementStatus" />
            </template>
          </ElTableColumn>
        </ElTable>
        <div class="mb-8px mt-16px font-bold">银行水单</div>
        <div v-if="detailData.voucherUrls?.length" class="flex flex-wrap gap-8px">
          <ElImage
            v-for="(url, index) in detailData.voucherUrls"
            :key="url"
            :initial-index="index"
            :preview-src-list="detailData.voucherUrls"
            :src="url"
            class="h-120px w-120px"
            fit="cover"
            preview-teleported
          />
        </div>
        <span v-else class="text-gray-500">未上传</span>
      </template>
    </div>
  </Dialog>
</template>
