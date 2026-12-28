<!-- 代码编辑器（CodeMirror 5）：高度跟随父容器；AJ 报表的 SQL 补全用 AjMonacoEditor -->
<script lang="ts" setup>
import type { CodeEditorProps, CodeEditorValidation } from './types'

import CodeMirrorEditor from './code-mirror.vue'
import { MODE } from './types'

defineOptions({ name: 'CodeEditor' })

const props = withDefaults(defineProps<CodeEditorProps>(), {
  mode: MODE.JSON,
  value: '',
  readonly: false,
  bordered: false,
  autoFormat: true
})
const emit = defineEmits<{
  'update:value': [value: string]
  change: [value: string]
  validate: [result: CodeEditorValidation]
}>()

const text = ref(formatValue(props.value)) // 编辑器里的当前文本
const errorIndex = ref<number>() // JSON 解析出错的字符位置
let lastValidation: CodeEditorValidation | undefined // 上次通知的校验结果，结果不变时不重复通知

/** 去掉字符串之外的空白，用于判断格式化前后内容是否一致 */
function stripJsonWhitespace(value: string) {
  return value.replace(/("(?:\\.|[^"\\])*")|\s+/g, (_, quoted?: string) => quoted ?? '')
}

/** autoFormat：JSON 模式下把外部传入的值格式化为 2 空格缩进；非法 JSON、或格式化会改变内容（大整数、1.0、转义写法）时保留原文 */
function formatValue(value: string) {
  if (!props.autoFormat || props.mode !== MODE.JSON || !value) {
    return value
  }
  try {
    const parsed = JSON.parse(value)
    if (JSON.stringify(parsed) !== stripJsonWhitespace(value)) {
      return value
    }
    return JSON.stringify(parsed, null, 2)
  } catch {
    return value
  }
}

/** 从 JSON.parse 的错误信息里取出错位置（Chrome 带 position，Firefox 带 line / column），取不到时标在末尾 */
function getErrorIndex(value: string, errorMessage: string) {
  const lineColumn = /line (\d+) column (\d+)/.exec(errorMessage)
  if (lineColumn) {
    const lines = value.split('\n').slice(0, Number(lineColumn[1]) - 1)
    return lines.reduce((sum, line) => sum + line.length + 1, 0) + Number(lineColumn[2]) - 1
  }
  const position = /position (\d+)/.exec(errorMessage)
  return position ? Number(position[1]) : value.length
}

/** json 模式：校验当前文本并标出错误位置，校验结果有变化时通知调用方；其他模式清除标记 */
function validateJson() {
  if (props.mode !== MODE.JSON) {
    errorIndex.value = undefined
    lastValidation = undefined
    return
  }
  let result: CodeEditorValidation = { valid: true }
  let index: number | undefined
  if (!text.value.trim()) {
    result = { valid: false, message: 'JSON 内容不能为空' }
  } else {
    try {
      JSON.parse(text.value)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      result = { valid: false, message }
      index = getErrorIndex(text.value, message)
    }
  }
  errorIndex.value = index
  if (lastValidation?.valid !== result.valid || lastValidation?.message !== result.message) {
    lastValidation = result
    emit('validate', result)
  }
}

/** 编辑器内容变化：不自动格式化，原样回写编辑中的文本（非法草稿也保留） */
function handleChange(value: string) {
  text.value = value
  validateJson()
  emit('update:value', value)
  emit('change', value)
}

/** 外部赋值：自己回写的值跳过，其余按 autoFormat 处理后显示 */
watch(
  () => props.value,
  (value) => {
    if (value === text.value) {
      return
    }
    text.value = formatValue(value)
    validateJson()
  }
)

watch(() => props.mode, validateJson)

/** 初始化 */
onMounted(validateJson)
</script>

<template>
  <!-- Esc 不冒泡到外层弹窗，避免在弹窗里编辑时误关弹窗、丢失未保存的内容 -->
  <div
    class="relative w-full h-full overflow-hidden"
    :class="{ 'border border-solid border-[var(--el-border-color)] rounded-4px': bordered }"
    @keydown.esc.stop
  >
    <CodeMirrorEditor
      :value="text"
      :mode="mode"
      :readonly="readonly"
      :error-index="errorIndex"
      @change="handleChange"
    />
  </div>
</template>
