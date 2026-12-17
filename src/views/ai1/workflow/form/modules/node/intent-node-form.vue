<!-- AI 工作流：意图识别节点配置。模型从意图里选出最匹配的一个，按命中的意图走对应的出口，都不匹配走「其它意图」 -->
<script setup lang="ts">
import type { WorkflowIntent } from '@/views/ai1/workflow/utils'
import { AiModelTypeEnum } from '@/utils/constants'
import { ModelSelect } from '@/views/ai1/model/components'
import {
  WORKFLOW_INTENT_MAX_COUNT,
  nextWorkflowIntentId,
  toConditionCaseHandle
} from '@/views/ai1/workflow/utils'
import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowIntentNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'remove-handle': [handleId: string] // 删除意图后，编辑器需删除该端口（sourceHandle）的出边
}>()

const config = defineModel<Record<string, any>>('config', { required: true }) // 意图识别节点配置（data.config），直接修改画布节点数据

const focusedField = ref<'query' | 'instruction'>('query')

const intents = computed<WorkflowIntent[]>(() => config.value.intents || []) // 意图列表；配置缺失时按空列表展示

/** 添加意图：编号自动生成、不可修改，保证出边 sourceHandle 稳定 */
function handleAddIntent() {
  if (!Array.isArray(config.value.intents)) {
    config.value.intents = []
  }
  const list: WorkflowIntent[] = config.value.intents
  list.push({ id: nextWorkflowIntentId(list), name: '', description: '' })
}

/** 删除意图：通知编辑器删除该意图出口的连线 */
function handleRemoveIntent(index: number) {
  const [removed] = config.value.intents.splice(index, 1)
  if (removed) {
    emit('remove-handle', toConditionCaseHandle(removed.id))
  }
}

/** 点击变量：追加到最近聚焦的识别内容或补充说明 */
function handleInsert(reference: string) {
  const field = focusedField.value
  config.value[field] = (config.value[field] || '') + reference
}
</script>

<template>
  <el-form label-position="top" size="default">
    <el-form-item label="对话模型" required>
      <ModelSelect
        v-model="config.modelId"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
        class="w-full"
        data-testid="workflow-intent-model-select"
      />
    </el-form-item>
    <el-form-item label="识别内容" required>
      <el-input
        v-model="config.query"
        type="textarea"
        :rows="3"
        placeholder="例如：{{start.question}}"
        @focus="focusedField = 'query'"
      />
    </el-form-item>
    <el-form-item label="意图" required>
      <div class="w-full">
        <div
          v-for="(item, index) in intents"
          :key="item.id"
          class="mb-8px border border-solid border-[var(--el-border-color)] rounded-6px p-10px"
          data-testid="workflow-intent-item"
        >
          <div class="mb-8px flex items-center gap-8px">
            <el-input v-model="item.name" placeholder="意图名称，例如：退款" maxlength="64" />
            <span class="shrink-0 text-12px text-[var(--el-text-color-secondary)]">
              {{ item.id }}
            </span>
            <el-button
              link
              type="danger"
              :disabled="intents.length <= 1"
              @click="handleRemoveIntent(index)"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-input
            v-model="item.description"
            type="textarea"
            :rows="2"
            placeholder="可选，说明什么情况属于这个意图，帮助模型区分"
            maxlength="500"
          />
        </div>
        <el-button
          plain
          :disabled="intents.length >= WORKFLOW_INTENT_MAX_COUNT"
          data-testid="workflow-intent-add"
          @click="handleAddIntent"
        >
          添加意图
        </el-button>
      </div>
    </el-form-item>
    <el-form-item label="补充说明">
      <el-input
        v-model="config.instruction"
        type="textarea"
        :rows="2"
        placeholder="可选，补充分类的规则"
        @focus="focusedField = 'instruction'"
      />
    </el-form-item>
    <div class="flex gap-8px">
      <el-form-item label="超时（秒）" class="flex-1">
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
      <el-form-item label="失败重试次数" class="flex-1">
        <el-input-number
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 0"
        />
      </el-form-item>
    </div>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      每个意图和「其它意图」各连一条出边；模型回复无法识别出意图时节点失败，不会静默走「其它意图」
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.branch }}</code
      >（命中的意图编号或 default）、<code v-pre>{{ 节点编号.intent }}</code
      >（意图名称）、<code v-pre>{{ 节点编号.reason }}</code
      >（理由）
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>
