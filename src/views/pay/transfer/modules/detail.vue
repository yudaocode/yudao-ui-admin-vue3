<script lang="ts" setup>
import type { PayTransferRespVO } from '@/api/pay/transfer'

import { getTransfer } from '@/api/pay/transfer'
import { formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PayTransferDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<PayTransferRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  detailLoading.value = true
  dialogVisible.value = true
  try {
    detailData.value = await getTransfer(id)
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="转账单详情" width="700px" :loading="detailLoading">
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="商户单号">
        <ElTag size="small">{{ detailData.merchantTransferId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="转账单号">
        <ElTag type="warning" size="small" v-if="detailData.no">{{ detailData.no }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应用编号">{{ detailData.appId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="转账状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.PAY_TRANSFER_STATUS"
          :value="detailData.status"
          size="small"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="转账金额">
        <ElTag type="success" size="small">
          {{ detailData.price != null ? `￥${formatFenToYuan(detailData.price)}` : '' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="转账时间">
        {{ formatDateTime(detailData.successTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 分割线 -->
    <ElDivider />
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="收款人姓名">{{ detailData.userName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="收款人账号">{{ detailData.userAccount }}</ElDescriptionsItem>
      <ElDescriptionsItem label="支付渠道">
        <DictTag
          v-if="detailData.channelCode"
          :type="DICT_TYPE.PAY_CHANNEL_CODE"
          :value="detailData.channelCode"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="支付 IP">{{ detailData.userIp }}</ElDescriptionsItem>
      <ElDescriptionsItem label="渠道单号">
        <ElTag size="small" type="success" v-if="detailData.channelTransferNo">
          {{ detailData.channelTransferNo }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通知 URL">{{ detailData.notifyUrl }}</ElDescriptionsItem>
    </ElDescriptions>
    <ElDivider />
    <ElDescriptions :column="1" label-class-name="desc-label" direction="vertical" border>
      <ElDescriptionsItem label="转账渠道通知内容">
        <ElText style="overflow-wrap: anywhere; white-space: pre-wrap">
          {{ detailData.channelNotifyData }}
        </ElText>
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElDivider />
    <div style="text-align: right">
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </div>
  </Dialog>
</template>
