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
    <el-descriptions :column="2" label-class-name="desc-label">
      <el-descriptions-item label="商户单号">
        <el-tag size="small">{{ detailData.merchantOrderId }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="支付单号">
        <el-tag type="warning" size="small" v-if="detailData.no">{{ detailData.no }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="应用编号">{{ detailData.appId }}</el-descriptions-item>
      <el-descriptions-item label="应用名称">{{ detailData.appName }}</el-descriptions-item>
      <el-descriptions-item label="支付状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.PAY_ORDER_STATUS"
          :value="detailData.status"
          size="small"
        />
      </el-descriptions-item>
      <el-descriptions-item label="支付金额">
        <el-tag type="success" size="small">
          {{ detailData.price != null ? `￥${formatFenToYuan(detailData.price)}` : '' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="手续费">
        <el-tag type="warning" size="small">
          {{
            detailData.channelFeePrice != null
              ? `￥${formatFenToYuan(detailData.channelFeePrice)}`
              : ''
          }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="手续费比例">
        {{
          detailData.channelFeeRate != null ? `${formatPercent(detailData.channelFeeRate)}%` : ''
        }}
      </el-descriptions-item>
      <el-descriptions-item label="支付时间">
        {{ formatDateTime(detailData.successTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="失效时间">
        {{ formatDateTime(detailData.expireTime) }}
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
      <el-descriptions-item label="商品标题">{{ detailData.subject }}</el-descriptions-item>
      <el-descriptions-item label="商品描述">{{ detailData.body }}</el-descriptions-item>
      <el-descriptions-item label="支付渠道">
        <DictTag
          v-if="detailData.channelCode"
          :type="DICT_TYPE.PAY_CHANNEL_CODE"
          :value="detailData.channelCode"
        />
      </el-descriptions-item>
      <el-descriptions-item label="支付 IP">{{ detailData.userIp }}</el-descriptions-item>
      <el-descriptions-item label="渠道单号">
        <el-tag size="small" type="success" v-if="detailData.channelOrderNo">
          {{ detailData.channelOrderNo }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="渠道用户">{{ detailData.channelUserId }}</el-descriptions-item>
      <el-descriptions-item label="退款金额">
        <el-tag size="small" type="danger">
          {{ detailData.refundPrice != null ? `￥${formatFenToYuan(detailData.refundPrice)}` : '' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="通知 URL">{{ detailData.notifyUrl }}</el-descriptions-item>
    </el-descriptions>
    <!-- 分割线 -->
    <el-divider />
    <el-descriptions :column="1" label-class-name="desc-label" direction="vertical" border>
      <el-descriptions-item label="支付通道异步回调内容">
        <el-text style="overflow-wrap: anywhere; white-space: pre-wrap">
          {{ detailData.extension?.channelNotifyData }}
        </el-text>
      </el-descriptions-item>
    </el-descriptions>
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
