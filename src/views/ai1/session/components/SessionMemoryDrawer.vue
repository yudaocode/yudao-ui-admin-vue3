<!-- AI 会话：我的长期记忆 -->
<template>
  <el-drawer v-model="visible" title="长期记忆" size="480px" append-to-body>
    <div v-loading="loading" class="h-full flex flex-col">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="mb-12px"
        title="长期记忆由历史对话定期归档生成，对话时会作为背景信息提供给 Agent。你可以修改或清空。"
      />
      <el-input
        v-model="content"
        type="textarea"
        :rows="18"
        resize="none"
        maxlength="2000"
        show-word-limit
        placeholder="暂无长期记忆，可直接填写，例如：## 用户画像&#10;- 后端工程师"
      />
      <div v-if="memory?.updateTime" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
        最近更新：{{ formatDate(memory.updateTime) }}
      </div>
    </div>
    <template #footer>
      <el-button type="danger" plain :disabled="loading || !memory" @click="handleClear">
        清空
      </el-button>
      <el-button type="primary" :loading="saving" :disabled="loading" @click="handleSave">
        保存
      </el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import type { AiAgentMemoryRespVO } from '@/api/ai1/memory'
import { clearMemoryMy, getMemoryMy, updateMemoryMy } from '@/api/ai1/memory'

defineOptions({ name: 'SessionMemoryDrawer' })

const props = defineProps<{
  agentId?: number // Agent 编号
}>()

const message = useMessage() // 消息弹窗

const visible = ref(false) // 是否显示
const loading = ref(false) // 加载中
const saving = ref(false) // 保存中
const memory = ref<AiAgentMemoryRespVO>() // 长期记忆
const MEMORY_MAX_LENGTH = 2000 // 记忆正文长度上限，与后端 @Size 一致
const content = ref('') // 编辑中的正文

/** 打开抽屉 */
const open = async () => {
  if (!props.agentId) {
    return
  }
  visible.value = true
  await getMemory()
}
defineExpose({ open })

/** 加载长期记忆 */
const getMemory = async () => {
  loading.value = true
  try {
    memory.value = (await getMemoryMy(props.agentId!)) || undefined
    content.value = memory.value?.content || ''
  } finally {
    loading.value = false
  }
}

/** 保存 */
const handleSave = async () => {
  if (!content.value.trim()) {
    message.warning('记忆正文不能为空；如需删除，请使用“清空”')
    return
  }
  if (content.value.trim().length > MEMORY_MAX_LENGTH) {
    message.warning(`记忆正文不能超过 ${MEMORY_MAX_LENGTH} 个字符，请精简后再保存`)
    return
  }
  saving.value = true
  try {
    await updateMemoryMy({ agentId: props.agentId!, content: content.value })
    message.success('保存成功')
    await getMemory()
  } finally {
    saving.value = false
  }
}

/** 清空：已有对话不会再被归档 */
const handleClear = async () => {
  try {
    await message.confirm('清空后，已有对话不会再被归档为记忆，确认清空？')
    await clearMemoryMy(props.agentId!)
    message.success('已清空')
    await getMemory()
  } catch {}
}
</script>
