<script lang="ts" setup>
import type { AiRequestLogRespVO } from '@/api/ai1/request-log'

import { useClipboard } from '@vueuse/core'

import { getRequestLog } from '@/api/ai1/request-log'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateRangeText, formatDateTime, formatMsDuration } from '@/utils/date'
import { formatTokenCount } from '@/views/ai1/utils'

defineOptions({ name: 'AiRequestLogDetail' })

const message = useMessage()
const { copy } = useClipboard({ legacy: true })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref({} as AiRequestLogRespVO)

const metadataText = computed(() => {
  const metadata = detailData.value.responseMetadata
  return metadata ? JSON.stringify(metadata, null, 2) : ''
})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = {} as AiRequestLogRespVO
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

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="600" :scroll="true" title="请求日志详情" width="860">
    <el-descriptions v-loading="detailLoading" :column="2" border>
      <el-descriptions-item label="日志编号" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="状态" min-width="120">
        <DictTag :type="DICT_TYPE.AI_REQUEST_LOG_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="请求编号" :span="2">
        <span class="break-all font-mono">{{ detailData.requestId }}</span>
        <el-button
          v-if="detailData.requestId"
          link
          type="primary"
          class="ml-8px"
          @click="copyRequestId(detailData.requestId)"
        >
          <Icon icon="ep:copy-document" class="mr-3px" /> 复制
        </el-button>
      </el-descriptions-item>
      <el-descriptions-item label="业务类型">
        <DictTag :type="DICT_TYPE.AI_REQUEST_LOG_BIZ_TYPE" :value="detailData.bizType" />
      </el-descriptions-item>
      <el-descriptions-item label="业务编号">
        {{ detailData.bizId }}
      </el-descriptions-item>
      <el-descriptions-item label="Agent 编号">
        {{ detailData.agentId ?? '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="会话编号">
        {{ detailData.sessionId ?? '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="用户编号" :span="2">
        {{ detailData.userId }}
      </el-descriptions-item>
      <el-descriptions-item label="模型平台">
        <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
      </el-descriptions-item>
      <el-descriptions-item label="模型编号">
        {{ detailData.modelId }}
      </el-descriptions-item>
      <el-descriptions-item label="模型标识" :span="2">
        {{ detailData.model }}
      </el-descriptions-item>
      <el-descriptions-item label="请求时间" :span="2">
        {{ formatDateRangeText(detailData.beginTime, detailData.endTime, 'YYYY-MM-DD HH:mm:ss') }}
      </el-descriptions-item>
      <el-descriptions-item label="请求耗时" :span="2">
        {{ formatMsDuration(detailData.duration) }}
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.errorMessage" label="错误信息" :span="2">
        <span class="whitespace-pre-wrap break-all text-[var(--el-color-danger)]">
          {{ detailData.errorMessage }}
        </span>
      </el-descriptions-item>
      <el-descriptions-item label="输入 Token">
        {{ formatTokenCount(detailData.inputTokens) }}
      </el-descriptions-item>
      <el-descriptions-item label="输出 Token">
        {{ formatTokenCount(detailData.outputTokens) }}
      </el-descriptions-item>
      <el-descriptions-item label="合计 Token" :span="2">
        {{ formatTokenCount(detailData.totalTokens) }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间" :span="2">
        {{ formatDateTime(detailData.createTime) }}
      </el-descriptions-item>
    </el-descriptions>
    <el-collapse class="mt-12px">
      <el-collapse-item name="responseMetadata">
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
        <el-empty v-else :image-size="60" description="未取得响应元数据" />
      </el-collapse-item>
    </el-collapse>
  </Dialog>
</template>
