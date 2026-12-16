<!-- AI 工作流：大模型节点配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="对话模型" required>
      <ModelSelect
        v-model="config.modelId"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
        class="w-full"
      />
    </el-form-item>
    <el-form-item label="系统提示词">
      <el-input
        v-model="config.systemPrompt"
        type="textarea"
        :rows="3"
        placeholder="可选，设定模型的角色与约束"
        @focus="focusedField = 'systemPrompt'"
      />
    </el-form-item>
    <el-form-item label="用户提示词" required>
      <el-input
        v-model="config.userPrompt"
        type="textarea"
        :rows="6"
        placeholder="例如：请根据以下资料回答 {{start.question}}"
        @focus="focusedField = 'userPrompt'"
      />
    </el-form-item>
    <div class="flex gap-8px">
      <el-form-item label="温度" class="flex-1">
        <el-input-number
          v-model="config.temperature"
          class="!w-full"
          :min="0"
          :max="2"
          :step="0.1"
          :precision="1"
          :value-on-clear="null"
          controls-position="right"
          placeholder="模型默认"
        />
      </el-form-item>
      <el-form-item label="最大输出 Token" class="flex-1">
        <el-input-number
          v-model="config.maxTokens"
          class="!w-full"
          :min="1"
          :step="256"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="模型默认"
        />
      </el-form-item>
    </div>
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
    <StructuredOutputField v-model:config="config" />
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（模型回复）、<code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { AiModelTypeEnum } from '@/views/ai1/utils/constants'
import ModelSelect from '@/views/ai1/model/components/ModelSelect.vue'
import NodeReferenceTags from './NodeReferenceTags.vue'
import StructuredOutputField from './StructuredOutputField.vue'

/** AI 工作流：大模型节点配置 */
defineOptions({ name: 'AiWorkflowLlmNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const focusedField = ref<'systemPrompt' | 'userPrompt'>('userPrompt')

/** 点击变量：追加到最近聚焦的提示词 */
const handleInsert = (reference: string) => {
  const field = focusedField.value
  config.value[field] = (config.value[field] || '') + reference
}
</script>
