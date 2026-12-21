<script lang="ts" setup>
import type { PayRefundDetailsRespVO } from '@/api/pay/refund'

import { getRefund } from '@/api/pay/refund'
import { formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PayRefundDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<PayRefundDetailsRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  detailLoading.value = true
  dialogVisible.value = true
  try {
    detailData.value = await getRefund(id)
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="详情" width="700px" :loading="detailLoading">
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="商户退款单号">
        <ElTag size="small">{{ detailData.merchantRefundId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="渠道退款单号">
        <ElTag type="success" size="small" v-if="detailData.channelRefundNo">
          {{ detailData.channelRefundNo }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="商户支付单号">
        <ElTag size="small">{{ detailData.merchantOrderId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="渠道支付单号">
        <ElTag type="success" size="small">{{ detailData.channelOrderNo }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应用编号">{{ detailData.appId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="应用名称">{{ detailData.appName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="支付金额">
        <ElTag type="success" size="small">
          {{ detailData.payPrice != null ? `￥${formatFenToYuan(detailData.payPrice)}` : '' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="退款金额">
        <ElTag size="small" type="danger">
          {{ detailData.refundPrice != null ? `￥${formatFenToYuan(detailData.refundPrice)}` : '' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="退款状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.PAY_REFUND_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="退款时间">
        {{ formatDateTime(detailData.successTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="更新时间">
        {{ formatDateTime(detailData.updateTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 分割线 -->
    <ElDivider />
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="退款渠道">
        <DictTag
          v-if="detailData.channelCode"
          :type="DICT_TYPE.PAY_CHANNEL_CODE"
          :value="detailData.channelCode"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="退款原因">{{ detailData.reason }}</ElDescriptionsItem>
      <ElDescriptionsItem label="退款 IP">{{ detailData.userIp }}</ElDescriptionsItem>
      <ElDescriptionsItem label="通知 URL">{{ detailData.notifyUrl }}</ElDescriptionsItem>
    </ElDescriptions>
    <!-- 分割线 -->
    <ElDivider />
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="渠道错误码">
        {{ detailData.channelErrorCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="渠道错误码描述">
        {{ detailData.channelErrorMsg }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElDescriptions :column="1" label-class-name="desc-label" direction="vertical" border>
      <ElDescriptionsItem label="支付通道异步回调内容">
        <ElText style="overflow-wrap: anywhere; white-space: pre-wrap">
          {{ detailData.channelNotifyData }}
        </ElText>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
