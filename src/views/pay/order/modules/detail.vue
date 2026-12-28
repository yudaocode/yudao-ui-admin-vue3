<script lang="ts" setup>
import type { PayOrderDetailsRespVO } from '@/api/pay/order'

import { getOrderDetail } from '@/api/pay/order'
import { formatFenToYuan, formatPercent } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PayOrderDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<PayOrderDetailsRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  detailLoading.value = true
  dialogVisible.value = true
  try {
    const data = await getOrderDetail(id)
    if (!data) {
      message.warning('支付订单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="订单详情" width="700px" :loading="detailLoading">
    <ElDescriptions :column="2" label-class-name="desc-label">
      <ElDescriptionsItem label="商户单号">
        <ElTag size="small">{{ detailData.merchantOrderId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="支付单号">
        <ElTag type="warning" size="small" v-if="detailData.no">{{ detailData.no }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应用编号">{{ detailData.appId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="应用名称">{{ detailData.appName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="支付状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.PAY_ORDER_STATUS"
          :value="detailData.status"
          size="small"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="支付金额">
        <ElTag type="success" size="small">
          {{ detailData.price != null ? `￥${formatFenToYuan(detailData.price)}` : '' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="手续费">
        <ElTag type="warning" size="small">
          {{
            detailData.channelFeePrice != null
              ? `￥${formatFenToYuan(detailData.channelFeePrice)}`
              : ''
          }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="手续费比例">
        {{
          detailData.channelFeeRate != null ? `${formatPercent(detailData.channelFeeRate)}%` : ''
        }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="支付时间">
        {{ formatDateTime(detailData.successTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="失效时间">
        {{ formatDateTime(detailData.expireTime) }}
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
      <ElDescriptionsItem label="商品标题">{{ detailData.subject }}</ElDescriptionsItem>
      <ElDescriptionsItem label="商品描述">{{ detailData.body }}</ElDescriptionsItem>
      <ElDescriptionsItem label="支付渠道">
        <DictTag
          v-if="detailData.channelCode"
          :type="DICT_TYPE.PAY_CHANNEL_CODE"
          :value="detailData.channelCode"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="支付 IP">{{ detailData.userIp }}</ElDescriptionsItem>
      <ElDescriptionsItem label="渠道单号">
        <ElTag size="small" type="success" v-if="detailData.channelOrderNo">
          {{ detailData.channelOrderNo }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="渠道用户">{{ detailData.channelUserId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="退款金额">
        <ElTag size="small" type="danger">
          {{ detailData.refundPrice != null ? `￥${formatFenToYuan(detailData.refundPrice)}` : '' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通知 URL">{{ detailData.notifyUrl }}</ElDescriptionsItem>
    </ElDescriptions>
    <!-- 分割线 -->
    <ElDivider />
    <ElDescriptions :column="1" label-class-name="desc-label" direction="vertical" border>
      <ElDescriptionsItem label="支付通道异步回调内容">
        <ElText style="overflow-wrap: anywhere; white-space: pre-wrap">
          {{ detailData.extension?.channelNotifyData }}
        </ElText>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>

<style>
.tag-purple {
  color: #722ed1;
  background: #f9f0ff;
  border-color: #d3adf7;
}

.tag-pink {
  color: #eb2f96;
  background: #fff0f6;
  border-color: #ffadd2;
}
</style>
