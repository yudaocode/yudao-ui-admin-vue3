<!-- 设计器 JSON 配置项（静态数据等）的编辑器：能解析成 JSON 时才回写对象、数组，非法草稿保留文本并显示解析错误 -->
<script lang="ts" setup>
import type { CodeEditorValidation } from '@/components/code-editor'

import { AJ_EDITOR_MODE } from '@/views/report/ajreport/utils'

import { AjMonacoEditor } from '../../../../components/aj-monaco-editor'

defineOptions({ name: 'ReportAjDashboardJsonCodeEditor' })

const props = withDefaults(
  defineProps<{
    height?: string // 编辑区高度
    mode?: string // view 只读，其他可编辑
    modelValue?: unknown
  }>(),
  {
    height: '400px',
    mode: 'view',
    modelValue: undefined
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: unknown]
  validate: [result: CodeEditorValidation]
}>()

/** 当前值转成编辑文本；未设值时同原来的编辑器从空对象开始 */
function stringify(value: unknown) {
  try {
    return JSON.stringify(value === undefined || value === '' ? {} : value, null, 2)
  } catch {
    return ''
  }
}

const text = ref(stringify(props.modelValue)) // 编辑中的 JSON 文本
const error = ref('') // 编辑文本的 JSON 解析错误
let lastEmitted: unknown // 最近一次回写的值，用于识别自己回写引起的变化

/** 编辑文本变化：合法时回写解析后的值 */
function handleChange(value: string) {
  try {
    lastEmitted = JSON.parse(value)
  } catch {
    return // 输入中途不是合法 JSON：不回写
  }
  emit('update:modelValue', lastEmitted)
}

/** 记录并转出校验结果 */
function handleValidate(result: CodeEditorValidation) {
  error.value = result.valid ? '' : result.message!
  emit('validate', result)
}

/** 外部改了值（不是本编辑器回写的）时重新显示；父级是响应式对象时读回的是回写值的代理，按原始值比较 */
watch(
  () => props.modelValue,
  (value) => {
    if (toRaw(value) !== lastEmitted) {
      text.value = stringify(value)
    }
  },
  { deep: true }
)
</script>

<template>
  <div>
    <div :style="{ height }">
      <AjMonacoEditor
        v-model:value="text"
        :mode="AJ_EDITOR_MODE.JSON"
        :readonly="mode === 'view'"
        bordered
        @change="handleChange"
        @validate="handleValidate"
      />
    </div>
    <div v-if="error" class="mt-4px text-12px text-[var(--el-color-danger)]">
      JSON 格式错误：{{ error }}
    </div>
  </div>
</template>
