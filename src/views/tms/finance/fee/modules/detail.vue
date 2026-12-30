<!-- 费用详情弹窗 -->
<script lang="ts" setup>
import type { TmsFeeRespVO } from '@/api/tms/finance/fee'

import { getFee } from '@/api/tms/finance/fee'
import { DICT_TYPE, TmsFeeDirectionEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsFeeDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsFeeRespVO>()
const isShared = computed(
  () => detailData.value?.direction === TmsFeeDirectionEnum.PAYABLE && !detailData.value.orderId
) // 是否为车次共享应付

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getFee(id)
    if (!data) {
      message.error('费用不存在')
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

/** 供父组件打开费用详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="720px" title="费用详情">
    <div v-loading="loading" class="min-h-200px">
      <ElDescriptions v-if="detailData" :column="2" border>
        <ElDescriptionsItem label="方向">
          <DictTag :type="DICT_TYPE.TMS_FEE_DIRECTION" :value="detailData.direction" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="归属">
          {{ isShared ? '车次共享' : '订单直属' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="订单号">{{ detailData.orderNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="派车单号">{{ detailData.tripNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="往来方">
          {{ detailData.partyName || '无往来方' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="费用类型">
          <DictTag :type="DICT_TYPE.TMS_FEE_TYPE" :value="detailData.feeType" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="来源">
          <DictTag :type="DICT_TYPE.TMS_FEE_SOURCE_TYPE" :value="detailData.sourceType" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="金额(元)">
          {{ formatFenToYuan(detailData.amount) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="快照单价(元)">
          {{ formatFenToYuan(detailData.unitPrice) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="回单核收">
          {{ detailData.needReceiptStatus ? '核收后才能入账' : '不受限制' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="发生时间">
          {{ formatDateTime(detailData.occurTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="对账单号">
          {{ detailData.statementNo || '未入账' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="创建时间">
          {{ formatDateTime(detailData.createTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="备注" :span="2">{{ detailData.remark }}</ElDescriptionsItem>
        <ElDescriptionsItem :span="2" label="凭证">
          <div v-if="detailData.voucherUrls?.length" class="flex flex-wrap gap-8px">
            <ElImage
              v-for="(url, index) in detailData.voucherUrls"
              :key="url"
              :initial-index="index"
              :preview-src-list="detailData.voucherUrls"
              :src="url"
              class="h-100px w-100px"
              fit="cover"
              preview-teleported
            />
          </div>
          <span v-else>未上传</span>
        </ElDescriptionsItem>
      </ElDescriptions>
    </div>
  </Dialog>
</template>
