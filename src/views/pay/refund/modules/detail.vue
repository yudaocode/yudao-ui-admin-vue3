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
    <el-descriptions :column="2" label-class-name="desc-label">
      <el-descriptions-item label="商户退款单号">
        <el-tag size="small">{{ detailData.merchantRefundId }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="渠道退款单号">
        <el-tag type="success" size="small" v-if="detailData.channelRefundNo">
          {{ detailData.channelRefundNo }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="商户支付单号">
        <el-tag size="small">{{ detailData.merchantOrderId }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="渠道支付单号">
        <el-tag type="success" size="small">{{ detailData.channelOrderNo }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="应用编号">{{ detailData.appId }}</el-descriptions-item>
      <el-descriptions-item label="应用名称">{{ detailData.appName }}</el-descriptions-item>
      <el-descriptions-item label="支付金额">
        <el-tag type="success" size="small">
          {{ detailData.payPrice != null ? `￥${formatFenToYuan(detailData.payPrice)}` : '' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="退款金额">
        <el-tag size="small" type="danger">
          {{ detailData.refundPrice != null ? `￥${formatFenToYuan(detailData.refundPrice)}` : '' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="退款状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.PAY_REFUND_STATUS"
          :value="detailData.status"
        />
      </el-descriptions-item>
      <el-descriptions-item label="退款时间">
        {{ formatDateTime(detailData.successTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ formatDateTime(detailData.updateTime) }}
      </el-descriptions-item>
    </el-descriptions>
    <!-- 分割线 -->
    <el-divider />
    <el-descriptions :column="2" label-class-name="desc-label">
      <el-descriptions-item label="退款渠道">
        <DictTag
          v-if="detailData.channelCode"
          :type="DICT_TYPE.PAY_CHANNEL_CODE"
          :value="detailData.channelCode"
        />
      </el-descriptions-item>
      <el-descriptions-item label="退款原因">{{ detailData.reason }}</el-descriptions-item>
      <el-descriptions-item label="退款 IP">{{ detailData.userIp }}</el-descriptions-item>
      <el-descriptions-item label="通知 URL">{{ detailData.notifyUrl }}</el-descriptions-item>
    </el-descriptions>
    <!-- 分割线 -->
    <el-divider />
    <el-descriptions :column="2" label-class-name="desc-label">
      <el-descriptions-item label="渠道错误码">
        {{ detailData.channelErrorCode }}
      </el-descriptions-item>
      <el-descriptions-item label="渠道错误码描述">
        {{ detailData.channelErrorMsg }}
      </el-descriptions-item>
    </el-descriptions>
    <el-descriptions :column="1" label-class-name="desc-label" direction="vertical" border>
      <el-descriptions-item label="支付通道异步回调内容">
        <el-text style="overflow-wrap: anywhere; white-space: pre-wrap">
          {{ detailData.channelNotifyData }}
        </el-text>
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
