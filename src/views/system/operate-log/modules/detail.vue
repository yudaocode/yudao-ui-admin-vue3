<script lang="ts" setup>
import type { OperateLogRespVO } from '@/api/system/operate-log'

import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SystemOperateLogDetail' })

const dialogVisible = ref(false)
const detailData = ref<Partial<OperateLogRespVO>>({}) // 直接使用列表行数据

/** 打开弹窗 */
function open(row: OperateLogRespVO) {
  dialogVisible.value = true
  detailData.value = row
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="详情" width="800">
    <ElDescriptions :column="1" border>
      <ElDescriptionsItem label="日志主键" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="链路追踪" v-if="detailData.traceId">
        {{ detailData.traceId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作人编号">
        {{ detailData.userId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作人名字">
        {{ detailData.userName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作人 IP">
        {{ detailData.userIp }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作人 UA">
        {{ detailData.userAgent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作模块">
        {{ detailData.type }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作名">
        {{ detailData.subType }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作内容">
        {{ detailData.action }}
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detailData.extra" label="操作拓展参数">
        {{ detailData.extra }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求 URL">
        {{ detailData.requestMethod }} {{ detailData.requestUrl }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="业务编号">
        {{ detailData.bizId }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
