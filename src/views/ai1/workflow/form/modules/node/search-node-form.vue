<!-- AI 工作流：联网搜索节点配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="搜索内容" required>
      <el-input
        v-model="config.query"
        type="textarea"
        :rows="4"
        placeholder="例如：{{start.question}} 最新进展"
      />
    </el-form-item>
    <el-form-item label="结果条数">
      <el-input-number
        v-model="config.count"
        class="!w-full"
        :min="1"
        :max="10"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 5"
      />
    </el-form-item>
    <el-form-item label="返回摘要">
      <el-switch v-model="config.summary" />
    </el-form-item>
    <div class="flex gap-12px">
      <el-form-item class="flex-1" label="超时（秒）">
        <el-input-number
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="30"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 15"
        />
      </el-form-item>
      <el-form-item class="flex-1" label="重试次数">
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
      使用与 Agent
      联网搜索相同的配置（yudao.ai1.web-search），未启用时节点失败；只搜索，不读取网页正文
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（带 [n] 编号的结果文本）、<code v-pre>{{ 节点编号.results }}</code
      >（数组）、<code v-pre>{{ 节点编号.total }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：联网搜索节点配置 */
defineOptions({ name: 'AiWorkflowSearchNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

/** 点击变量：追加到搜索内容 */
const handleInsert = (reference: string) => {
  config.value.query = (config.value.query || '') + reference
}
</script>
