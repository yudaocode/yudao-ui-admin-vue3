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
    <el-descriptions :column="2">
      <el-descriptions-item label="通知状态" :span="2">
        <DictTag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="detailData.status!" />
      </el-descriptions-item>
      <el-descriptions-item label="商户订单编号" :span="2">
        <el-tag>{{ detailData.merchantOrderId }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="商户退款编号" :span="2" v-if="detailData.merchantRefundId">
        <el-tag>{{ detailData.merchantRefundId }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="商户转账编号" :span="2" v-if="detailData.merchantTransferId">
        <el-tag>{{ detailData.merchantTransferId }}</el-tag>
      </el-descriptions-item>

      <el-descriptions-item label="应用编号">{{ detailData.appId }}</el-descriptions-item>
      <el-descriptions-item label="应用名称">{{ detailData.appName }}</el-descriptions-item>

      <el-descriptions-item label="关联编号">{{ detailData.dataId }}</el-descriptions-item>
      <el-descriptions-item label="通知类型">
        <DictTag :type="DICT_TYPE.PAY_NOTIFY_TYPE" :value="detailData.type!" />
      </el-descriptions-item>

      <el-descriptions-item label="通知次数">{{ detailData.notifyTimes }}</el-descriptions-item>
      <el-descriptions-item label="最大通知次数">
        {{ detailData.maxNotifyTimes }}
      </el-descriptions-item>

      <el-descriptions-item label="最后通知时间">
        {{ formatDateTime(detailData.lastExecuteTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="下次通知时间">
        {{ formatDateTime(detailData.nextNotifyTime) }}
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

    <el-descriptions :column="1" direction="vertical" border>
      <el-descriptions-item label="回调日志">
        <el-table :data="detailData.logs || []">
          <el-table-column label="日志编号" align="center" prop="id" />
          <el-table-column label="通知状态" align="center" prop="status">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="scope.row.status" />
            </template>
          </el-table-column>
          <el-table-column label="通知次数" align="center" prop="notifyTimes" />
          <el-table-column label="通知时间" align="center" prop="lastExecuteTime" width="180">
            <template #default="scope">
              <span>{{ formatDateTime(scope.row.createTime) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="响应结果" align="center" prop="response" />
        </el-table>
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
