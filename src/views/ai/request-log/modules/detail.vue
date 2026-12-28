<script lang="ts" setup>
import type { AiRequestLogRespVO } from '@/api/ai/request-log'

import { useClipboard } from '@vueuse/core'

import { getRequestLog } from '@/api/ai/request-log'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateRangeText, formatDateTime, formatMsDuration } from '@/utils/date'
import { formatTokenCount } from '@/views/ai/utils'

defineOptions({ name: 'AiRequestLogDetail' })

const message = useMessage()
const { copy } = useClipboard({ legacy: true })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<AiRequestLogRespVO>>({})

const metadataText = computed(() => {
  const metadata = detailData.value.responseMetadata
  return metadata ? JSON.stringify(metadata, null, 2) : ''
})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = {}
  detailLoading.value = true
  try {
    detailData.value = await getRequestLog(id)
  } finally {
    detailLoading.value = false
  }
}

/** 复制请求编号 */
async function copyRequestId(requestId: string) {
  await copy(requestId)
  message.success('复制成功')
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="600" :scroll="true" title="请求日志详情" width="860">
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="日志编号" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="状态" min-width="120">
        <DictTag :type="DICT_TYPE.AI_REQUEST_LOG_STATUS" :value="detailData.status ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求编号" :span="2">
        <span class="break-all font-mono">{{ detailData.requestId }}</span>
        <ElButton
          v-if="detailData.requestId"
          link
          type="primary"
          class="ml-8px"
          @click="copyRequestId(detailData.requestId ?? '')"
        >
          <Icon icon="ep:copy-document" class="mr-3px" /> 复制
        </ElButton>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="业务类型">
        <DictTag :type="DICT_TYPE.AI_REQUEST_LOG_BIZ_TYPE" :value="detailData.bizType ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="业务编号">
        {{ detailData.bizId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="Agent 编号">{{ detailData.agentId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="会话编号">{{ detailData.sessionId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用户编号" :span="2">
        {{ detailData.userId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型平台">
        <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型编号">
        {{ detailData.modelId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型标识" :span="2">
        {{ detailData.model }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求时间" :span="2">
        {{ formatDateRangeText(detailData.beginTime, detailData.endTime, 'YYYY-MM-DD HH:mm:ss') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求耗时" :span="2">
        {{ formatMsDuration(detailData.duration) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detailData.errorMessage" label="错误信息" :span="2">
        <span class="whitespace-pre-wrap break-all text-[var(--el-color-danger)]">
          {{ detailData.errorMessage }}
        </span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="输入 Token">
        {{ formatTokenCount(detailData.inputTokens) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="输出 Token">
        {{ formatTokenCount(detailData.outputTokens) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="合计 Token" :span="2">
        {{ formatTokenCount(detailData.totalTokens) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间" :span="2">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElCollapse class="mt-12px">
      <ElCollapseItem name="responseMetadata">
        <template #title>
          <span>响应元数据</span>
          <span v-if="!metadataText" class="ml-8px text-[var(--el-text-color-secondary)]">
            （未取得）
          </span>
        </template>
        <pre
          v-if="metadataText"
          v-text="metadataText"
          class="m-0 max-h-360px overflow-auto whitespace-pre rounded-4px bg-[var(--el-fill-color-light)] p-12px font-mono text-12px leading-normal"
        ></pre>
        <ElEmpty v-else :image-size="60" description="未取得响应元数据" />
      </ElCollapseItem>
    </ElCollapse>
  </Dialog>
</template>
