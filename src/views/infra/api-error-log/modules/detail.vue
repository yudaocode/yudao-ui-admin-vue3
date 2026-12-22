<script lang="ts" setup>
import type { ApiErrorLogRespVO } from '@/api/infra/api-error-log'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ApiErrorLogDetail' })

const dialogVisible = ref(false)
const detailData = ref<Partial<ApiErrorLogRespVO>>({})

/** 打开弹窗 */
function open(data: ApiErrorLogRespVO) {
  dialogVisible.value = true
  // 列表行已包含全部详情字段，直接展示
  detailData.value = data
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
      <ElDescriptionsItem label="链路追踪">
        {{ detailData.traceId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应用名">
        {{ detailData.applicationName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户编号">
        {{ detailData.userId }}
        <dict-tag
          v-if="detailData.userType !== undefined"
          :type="DICT_TYPE.USER_TYPE"
          :value="detailData.userType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户 IP">
        {{ detailData.userIp }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户 UA">
        {{ detailData.userAgent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求信息">
        {{ detailData.requestMethod }} {{ detailData.requestUrl }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求参数">
        {{ detailData.requestParams }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="异常时间">
        {{ formatDateTime(detailData.exceptionTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="异常名">
        {{ detailData.exceptionName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detailData.exceptionStackTrace" label="异常堆栈">
        <ElInput
          v-model="detailData.exceptionStackTrace"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="处理状态">
        <dict-tag
          v-if="detailData.processStatus !== undefined"
          :type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS"
          :value="detailData.processStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detailData.processUserId" label="处理人">
        {{ detailData.processUserId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detailData.processTime" label="处理时间">
        {{ formatDateTime(detailData.processTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
