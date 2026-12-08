<!-- AI 工作流：思维导图节点配置。复用思维导图创作的系统提示词，输出最多四级标题的 Markdown -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="对话模型" required>
      <ModelSelect
        v-model="config.modelId"
        class="w-full"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
      />
    </el-form-item>
    <el-form-item label="主题" required>
      <el-input
        v-model="config.prompt"
        type="textarea"
        :rows="6"
        placeholder="例如：把 {{llm_1.text}} 整理成思维导图"
      />
    </el-form-item>
    <el-form-item label="超时（秒）">
      <el-input-number
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        :placeholder="`默认 ${timeout.default}`"
      />
    </el-form-item>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      复用思维导图：记录在「我的思维导图」，用量记入请求日志；失败不重试，停止、超时会取消生成
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（Markdown）、<code v-pre>{{ 节点编号.mindMapId }}</code
      >、<code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/views/ai1/utils/constants'
import ModelSelect from '@/views/ai1/model/components/ModelSelect.vue'
import { WORKFLOW_MEDIA_TIMEOUTS } from '../../../utils/node'
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：思维导图节点配置 */
defineOptions({ name: 'AiWorkflowMindMapNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.MINDMAP]

/** 点击变量：追加到主题 */
const handleInsert = (reference: string) => {
  config.value.prompt = (config.value.prompt || '') + reference
}
</script>
