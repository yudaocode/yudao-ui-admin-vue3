<!-- AI 工作流：结构化输出（大模型、Agent 节点）。开启后模型只输出符合 JSON Schema 的 JSON 对象 -->
<script setup lang="ts">
import type { WorkflowStructuredOutput } from '@/views/ai1/workflow/utils'
import {
  WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA,
  validateWorkflowStructuredSchema
} from '@/views/ai1/workflow/utils'

defineOptions({ name: 'AiWorkflowStructuredOutputField' })

const config = defineModel<Record<string, any>>('config', { required: true }) // 节点配置（data.config），直接修改其中的 structuredOutput

const message = useMessage()

const structuredOutput = computed<WorkflowStructuredOutput>(
  () => config.value.structuredOutput || {}
) // 结构化输出配置；缺省时按未开启展示
const schemaError = computed(() => validateWorkflowStructuredSchema(structuredOutput.value.schema)) // JSON Schema 的错误

/** 格式化 JSON Schema：不是合法的 JSON 时提示，不改内容 */
function handleFormat() {
  try {
    structuredOutput.value.schema = JSON.stringify(
      JSON.parse(structuredOutput.value.schema || ''),
      null,
      2
    )
  } catch {
    message.warning('不是合法的 JSON，无法格式化')
  }
}

/** 开关：第一次开启时填入默认的 JSON Schema；关闭时保留已填写的 Schema */
function handleEnabledChange(enabled: string | number | boolean) {
  config.value.structuredOutput = {
    enabled: !!enabled,
    schema: structuredOutput.value.schema || WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA
  }
}
</script>

<template>
  <el-form-item label="结构化输出">
    <div class="w-full">
      <div class="flex items-center gap-8px">
        <el-switch
          :model-value="!!structuredOutput.enabled"
          data-testid="workflow-structured-output-switch"
          @change="handleEnabledChange"
        />
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          开启后模型只输出 JSON，解析结果放在 <code v-pre>{{ 节点编号.structured }}</code>
        </span>
      </div>
      <template v-if="structuredOutput.enabled">
        <el-input
          v-model="structuredOutput.schema"
          class="mt-8px"
          type="textarea"
          :rows="8"
          placeholder="JSON Schema，顶层的 type 必须是 object"
          data-testid="workflow-structured-output-schema"
        />
        <div class="mt-4px flex items-start justify-between gap-8px">
          <span class="text-12px leading-22px text-[var(--el-color-danger)]">{{
            schemaError
          }}</span>
          <el-button
            link
            type="primary"
            class="shrink-0"
            data-testid="workflow-structured-output-format"
            @click="handleFormat"
          >
            格式化
          </el-button>
        </div>
        <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
          按 required 与各属性的 type 检查模型回复，不符合时节点失败；下游用
          <code v-pre>{{ 节点编号.structured.属性 }}</code> 引用
        </div>
      </template>
    </div>
  </el-form-item>
</template>
