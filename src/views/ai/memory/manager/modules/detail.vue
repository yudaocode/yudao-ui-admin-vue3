<!-- AI 长期记忆详情弹窗 -->
<script setup lang="ts">
import type { AiAgentMemoryRespVO } from '@/api/ai/memory'

import { formatDateTime } from '@/utils/date'
import { MarkdownView } from '@/components/markdown-view'

defineOptions({ name: 'AiMemoryDetail' })

const dialogVisible = ref(false)
const detailData = ref<AiAgentMemoryRespVO>()

/** 打开弹窗 */
function open(row: AiAgentMemoryRespVO) {
  dialogVisible.value = true
  detailData.value = row
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="长期记忆详情" v-model="dialogVisible" width="800px">
    <ElDescriptions :column="2" :label-width="120" border>
      <ElDescriptionsItem label="Agent">
        {{ detailData?.agentName || detailData?.agentId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户">
        {{ detailData?.userNickname || detailData?.userId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="已归档消息编号">
        {{ detailData?.lastMessageId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="更新时间">
        {{ formatDateTime(detailData?.updateTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElDivider content-position="left">记忆内容</ElDivider>
    <MarkdownView v-if="detailData?.content" :content="detailData.content" />
    <ElEmpty v-else description="暂无记忆内容" :image-size="60" />
  </Dialog>
</template>
