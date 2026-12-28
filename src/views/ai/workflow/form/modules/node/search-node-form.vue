<!-- AI 工作流：联网搜索节点配置 -->
<script setup lang="ts">
import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowSearchNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

/** 点击变量：追加到搜索内容 */
function handleInsert(reference: string) {
  config.value.query = (config.value.query || '') + reference
}
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="搜索内容" required>
      <ElInput
        v-model="config.query"
        type="textarea"
        :rows="4"
        placeholder="例如：{{start.question}} 最新进展"
      />
    </ElFormItem>
    <ElFormItem label="结果条数">
      <ElInputNumber
        v-model="config.count"
        class="!w-full"
        :min="1"
        :max="10"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 5"
      />
    </ElFormItem>
    <ElFormItem label="返回摘要">
      <ElSwitch v-model="config.summary" />
    </ElFormItem>
    <div class="flex gap-12px">
      <ElFormItem class="flex-1" label="超时（秒）">
        <ElInputNumber
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="30"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 15"
        />
      </ElFormItem>
      <ElFormItem class="flex-1" label="重试次数">
        <ElInputNumber
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 0"
        />
      </ElFormItem>
    </div>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      使用与 Agent
      联网搜索相同的配置（yudao.ai.web-search），未启用时节点失败；只搜索，不读取网页正文
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（带 [n] 编号的结果文本）、<code v-pre>{{ 节点编号.results }}</code
      >（数组）、<code v-pre>{{ 节点编号.total }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
