<!-- AI 工作流：工具执行节点配置。直接执行工具管理里的一个工具（内置或自定义脚本），不经过模型 -->
<script setup lang="ts">
import type { AiToolRespVO } from '@/api/ai/tool'
import type { WorkflowNameValue } from '@/views/ai/workflow/utils'

import { getSimpleToolList } from '@/api/ai/tool'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { WORKFLOW_TOOL_TIMEOUTS, getWorkflowSchemaArguments } from '@/views/ai/workflow/utils'

import NameValueList from './name-value-list.vue'
import NodeReferenceTags from './node-reference-tags.vue'
import SchemaArgumentHint from './schema-argument-hint.vue'

defineOptions({ name: 'AiWorkflowToolNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择工具后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.TOOL]
const tools = ref<AiToolRespVO[]>([])
const loading = ref(false)
const focusedIndex = ref<number>() // 最近聚焦的入参下标，用于插入变量

const selectedTool = computed(() => tools.value.find((tool) => tool.id === config.value.toolId))
const schemaArguments = computed(() => getWorkflowSchemaArguments(selectedTool.value?.inputSchema)) // 选中工具的入参结构

/** 切换工具：回传名称，按入参结构重建入参，保留同名入参已填写的值 */
function handleToolChange() {
  if (selectedTool.value) {
    emit('resource-name', selectedTool.value.id, selectedTool.value.name)
  }
  const current: WorkflowNameValue[] = config.value.arguments || []
  config.value.arguments = schemaArguments.value.map((item) => ({
    name: item.name,
    value: current.find((argument) => argument.name === item.name)?.value || ''
  }))
  focusedIndex.value = undefined
}

/** 点击变量：追加到最近聚焦的入参值；未聚焦时追加到第一个入参 */
function handleInsert(reference: string) {
  const target: WorkflowNameValue | undefined = config.value.arguments?.[focusedIndex.value ?? 0]
  if (target) {
    target.value = (target.value || '') + reference
  }
}

/** 加载可用的工具 */
async function getToolList() {
  loading.value = true
  try {
    tools.value = await getSimpleToolList()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getToolList)
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="工具" required>
      <ElSelect
        v-model="config.toolId"
        class="w-full"
        placeholder="请选择工具"
        filterable
        :loading="loading"
        data-testid="workflow-tool-select"
        @change="handleToolChange"
      >
        <ElOption
          v-for="tool in tools"
          :key="tool.id"
          :label="tool.name"
          :value="tool.id!"
          :disabled="tool.needConfirm"
        >
          <span>{{ tool.name }}</span>
          <span
            v-if="tool.needConfirm"
            class="ml-8px text-12px text-[var(--el-text-color-secondary)]"
          >
            需确认，不能在工作流里执行
          </span>
        </ElOption>
      </ElSelect>
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        {{
          selectedTool?.description ||
          '列出你可用的工具（启用，且已公开或由你创建）；运行时按发起用户再次校验'
        }}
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
      入参的值整串只是一个引用时保留原始类型，其它文本按工具的入参结构转成数字、布尔、对象、数组；
      调用前需要用户确认的工具不能执行，需要人工把关时在前面加「人工确认」节点；不重试
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（结果文本）、<code v-pre>{{ 节点编号.json }}</code
      >（结果是 JSON 时的解析结果）
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
