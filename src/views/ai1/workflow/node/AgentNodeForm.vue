<!-- AI 工作流：Agent 节点配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="Agent" required>
      <!-- TODO @AI：可以使用 agent select 组件么，更通用一点点； -->
      <el-select
        v-model="config.agentId"
        class="w-full"
        placeholder="请选择 Agent"
        filterable
        :loading="agentLoading"
      >
        <el-option v-for="agent in agents" :key="agent.id" :label="agent.name" :value="agent.id!" />
      </el-select>
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        列出你可用的 Agent（启用，且已公开或由你创建）；运行时按发起用户再次校验
      </div>
    </el-form-item>
    <el-form-item label="输入提示" required>
      <el-input
        v-model="config.prompt"
        type="textarea"
        :rows="6"
        placeholder="例如：请总结 {{start.question}}"
      />
    </el-form-item>
    <el-form-item label="超时（秒）">
      <el-input-number
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="300"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 120"
      />
    </el-form-item>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      使用 Agent 的系统指令、模型与知识库、MCP、技能工具，单次回答，不创建会话、不重试；
      不支持提问用户、计划清单、子 Agent、沙箱、联网搜索与长期记忆
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（回答）、<code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { AgentApi, type Agent } from '@/api/ai1/agent'
import NodeReferenceTags from './NodeReferenceTags.vue'

/** AI 工作流：Agent 节点配置 */
defineOptions({ name: 'AiWorkflowAgentNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const agents = ref<Agent[]>([])
const agentLoading = ref(false)

/** 点击变量：追加到输入提示 */
const handleInsert = (reference: string) => {
  config.value.prompt = (config.value.prompt || '') + reference
}

onMounted(async () => {
  agentLoading.value = true
  try {
    agents.value = await AgentApi.getAgentSimpleList()
  } finally {
    agentLoading.value = false
  }
})
</script>
