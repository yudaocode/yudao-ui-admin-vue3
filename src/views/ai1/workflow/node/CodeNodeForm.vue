<!-- AI 工作流：JS 代码节点配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-alert
      v-if="!scriptPermitted"
      class="mb-12px"
      type="warning"
      title="没有 HTTP 请求、JS 代码节点的权限（ai1:workflow:script），含此节点的工作流不能保存、运行"
      :closable="false"
      show-icon
    />
    <el-form-item label="输入变量">
      <NameValueList
        v-model="config.inputs"
        field="inputs"
        name-placeholder="变量名"
        value-placeholder="值，如 {{start.query}}"
        @focus="(_, index) => (focusedIndex = index)"
      />
      <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
        在代码中以 input.变量名 读取；值只是一个引用时保留原始类型（对象、数字等）
      </div>
    </el-form-item>
    <el-form-item label="代码" required>
      <el-input
        v-model="config.code"
        class="font-mono"
        type="textarea"
        :rows="12"
        spellcheck="false"
        placeholder="function main(input) { return { result: input.text } }"
      />
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        只做 JSON 数据转换：main 必须返回对象，不能访问 Java、文件、网络；返回值序列化后不超过 64K
        字符
      </div>
    </el-form-item>
    <el-form-item label="超时（秒）">
      <el-input-number
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="5"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 5"
      />
    </el-form-item>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：main 返回对象的字段，例如 <code v-pre>{{ 节点编号.result }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { checkPermi } from '@/utils/permission'
import type { WorkflowNameValue } from './constants'
import NameValueList from './NameValueList.vue'
import NodeReferenceTags from './NodeReferenceTags.vue'

/** AI 工作流：JS 代码节点配置 */
defineOptions({ name: 'AiWorkflowCodeNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const scriptPermitted = computed(() => checkPermi(['ai1:workflow:script'])) // 是否有脚本节点权限：没有时后端拒绝保存、运行
const focusedIndex = ref(0) // 最近编辑的输入变量下标

/** 点击变量：写入最近编辑的输入变量的值；没有输入变量时新增一个 */
const handleInsert = (reference: string) => {
  if (!Array.isArray(config.value.inputs)) {
    config.value.inputs = []
  }
  const inputs: WorkflowNameValue[] = config.value.inputs
  const item = inputs[focusedIndex.value] || inputs[0]
  if (item) {
    item.value = (item.value || '') + reference
  } else {
    inputs.push({ name: `input${inputs.length + 1}`, value: reference })
  }
}
</script>
