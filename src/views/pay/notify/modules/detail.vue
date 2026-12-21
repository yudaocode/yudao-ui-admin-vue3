<script lang="ts" setup>
import type { PayNotifyTaskDetailRespVO } from '@/api/pay/notify'

import { getNotifyTaskDetail } from '@/api/pay/notify'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PayNotifyDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<PayNotifyTaskDetailRespVO>>({
  logs: []
})

/** 打开弹窗 */
async function open(id: number) {
  detailLoading.value = true
  dialogVisible.value = true
  try {
    const data = await getNotifyTaskDetail(id)
    if (!data) {
      message.warning('回调通知不存在')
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
  <Dialog v-model="dialogVisible" title="通知详情" width="50%" :loading="detailLoading">
    <ElDescriptions :column="2">
      <ElDescriptionsItem label="通知状态" :span="2">
        <DictTag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="detailData.status!" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="商户订单编号" :span="2">
        <ElTag>{{ detailData.merchantOrderId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="商户退款编号" :span="2" v-if="detailData.merchantRefundId">
        <ElTag>{{ detailData.merchantRefundId }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="商户转账编号" :span="2" v-if="detailData.merchantTransferId">
        <ElTag>{{ detailData.merchantTransferId }}</ElTag>
      </ElDescriptionsItem>

      <ElDescriptionsItem label="应用编号">{{ detailData.appId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="应用名称">{{ detailData.appName }}</ElDescriptionsItem>

      <ElDescriptionsItem label="关联编号">{{ detailData.dataId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="通知类型">
        <DictTag :type="DICT_TYPE.PAY_NOTIFY_TYPE" :value="detailData.type!" />
      </ElDescriptionsItem>

      <ElDescriptionsItem label="通知次数">{{ detailData.notifyTimes }}</ElDescriptionsItem>
      <ElDescriptionsItem label="最大通知次数">
        {{ detailData.maxNotifyTimes }}
      </ElDescriptionsItem>

      <ElDescriptionsItem label="最后通知时间">
        {{ formatDateTime(detailData.lastExecuteTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="下次通知时间">
        {{ formatDateTime(detailData.nextNotifyTime) }}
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

    <ElDescriptions :column="1" direction="vertical" border>
      <ElDescriptionsItem label="回调日志">
        <ElTable :data="detailData.logs || []">
          <ElTableColumn label="日志编号" align="center" prop="id" />
          <ElTableColumn label="通知状态" align="center" prop="status">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="通知次数" align="center" prop="notifyTimes" />
          <ElTableColumn label="通知时间" align="center" prop="lastExecuteTime" width="180">
            <template #default="scope">
              <span>{{ formatDateTime(scope.row.createTime) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="响应结果" align="center" prop="response" />
        </ElTable>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
