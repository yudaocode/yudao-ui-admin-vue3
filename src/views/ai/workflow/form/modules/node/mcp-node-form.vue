<!-- AI 工作流：MCP 调用节点配置。直接调用 MCP 服务的一个工具，不经过模型 -->
<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { WorkflowNameValue } from '@/views/ai/workflow/utils'

import { getSimpleMcpList } from '@/api/ai/mcp'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { WORKFLOW_TOOL_TIMEOUTS, getWorkflowSchemaArguments } from '@/views/ai/workflow/utils'

import NameValueList from './name-value-list.vue'
import NodeReferenceTags from './node-reference-tags.vue'
import SchemaArgumentHint from './schema-argument-hint.vue'

defineOptions({ name: 'AiWorkflowMcpNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择 MCP 服务后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.MCP]
const mcps = ref<AiMcpRespVO[]>([])
const loading = ref(false)
const focusedIndex = ref<number>() // 最近聚焦的入参下标，用于插入变量

const tools = computed(
  () => mcps.value.find((mcp) => mcp.id === config.value.mcpId)?.toolSchemas || []
) // 选中的 MCP 服务允许使用的工具
const selectedTool = computed(() => tools.value.find((tool) => tool.name === config.value.toolName))
const schemaArguments = computed(() => getWorkflowSchemaArguments(selectedTool.value?.inputSchema)) // 选中工具的入参结构

/** 按工具的入参结构重建入参：保留同名入参已填写的值 */
function resetArguments() {
  const current: WorkflowNameValue[] = config.value.arguments || []
  config.value.arguments = schemaArguments.value.map((item) => ({
    name: item.name,
    value: current.find((argument) => argument.name === item.name)?.value || ''
  }))
  focusedIndex.value = undefined
}

/** 切换 MCP 服务：回传名称，清空工具与入参 */
function handleMcpChange(id?: number) {
  const name = mcps.value.find((mcp) => mcp.id === id)?.name
  if (id && name) {
    emit('resource-name', id, name)
  }
  config.value.toolName = undefined
  config.value.arguments = []
  focusedIndex.value = undefined
}

/** 切换工具：按入参结构重建入参 */
function handleToolChange() {
  resetArguments()
}

/** 点击变量：追加到最近聚焦的入参值；未聚焦时追加到第一个入参 */
function handleInsert(reference: string) {
  const target: WorkflowNameValue | undefined = config.value.arguments?.[focusedIndex.value ?? 0]
  if (target) {
    target.value = (target.value || '') + reference
  }
}

/** 加载可用的 MCP 服务 */
async function getMcpList() {
  loading.value = true
  try {
    mcps.value = await getSimpleMcpList()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getMcpList)
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="MCP 服务" required>
      <ElSelect
        v-model="config.mcpId"
        class="w-full"
        placeholder="请选择 MCP 服务"
        filterable
        :loading="loading"
        data-testid="workflow-mcp-select"
        @change="handleMcpChange"
      >
        <ElOption v-for="mcp in mcps" :key="mcp.id" :label="mcp.name" :value="mcp.id!" />
      </ElSelect>
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        列出你可用的 MCP 服务（启用，且已公开或由你创建）；运行时按发起用户再次校验
      </div>
    </ElFormItem>
    <ElFormItem label="工具" required>
      <ElSelect
        v-model="config.toolName"
        class="w-full"
        placeholder="请选择工具"
        filterable
        :disabled="!config.mcpId"
        data-testid="workflow-mcp-tool-select"
        @change="handleToolChange"
      >
        <ElOption
          v-for="tool in tools"
          :key="tool.name"
          :label="tool.title ? `${tool.title}（${tool.name}）` : tool.name"
          :value="tool.name"
        />
      </ElSelect>
      <div
        v-if="selectedTool?.description"
        class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]"
      >
        {{ selectedTool.description }}
      </div>
      <div
        v-else-if="config.mcpId && !loading && tools.length === 0"
        class="mt-4px text-12px leading-18px text-[var(--el-color-warning)]"
      >
        该 MCP 服务没有允许使用的工具，请先在 MCP 管理里测试连接并勾选工具
      </div>
    </ElFormItem>
    <ElFormItem label="入参">
      <NameValueList
        v-model="config.arguments"
        field="arguments"
        name-placeholder="入参名"
        @focus="(_field, index) => (focusedIndex = index)"
      />
      <SchemaArgumentHint :schema-arguments="schemaArguments" />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      入参的值整串只是一个引用时保留原始类型，其它文本按工具的入参结构转成数字、布尔、对象、数组；不重试
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（结果文本）、<code v-pre>{{ 节点编号.json }}</code
      >（结果是 JSON 时的解析结果）
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
