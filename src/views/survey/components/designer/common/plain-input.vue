<!-- 文案输入：绑定 HTML 文案，按纯文本编辑 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus'

import { toPlainText, trimBlank } from '@/utils'

import { parseLines, toRichText } from '../utils'

defineOptions({ name: 'SurveyDesignerPlainInput' })

const props = defineProps<{
  modelValue?: string // HTML 文案
  placeholder?: string // 占位提示
  multiline?: boolean // 是否自动换行显示，内容仍为一行
}>()

const emit = defineEmits<{
  enter: []
  pasteLines: [lines: string[]]
  remove: []
  'update:modelValue': [value: string]
}>()

const instance = getCurrentInstance()

const text = ref(toPlainText(props.modelValue)) // 正在编辑的文本，保留输入中的首尾空格
const inputRef = ref<InputInstance>()

/** 输入文本 */
function handleInput(value: string) {
  text.value = value.replace(/[\r\n]+/g, ' ')
  emit('update:modelValue', toRichText(trimBlank(text.value)))
}

/** 回车新增下一项，空内容退格删除本项；输入法选词时不处理 */
function handleKeydown(event: Event | KeyboardEvent) {
  const { key, isComposing } = event as KeyboardEvent
  if (isComposing) {
    return
  }
  if (key === 'Enter') {
    event.preventDefault()
    emit('enter')
  } else if (key === 'Backspace' && !text.value) {
    event.preventDefault()
    emit('remove')
  }
}

/** 粘贴多行时交给父组件拆分为多项；父组件不支持拆分时合并为一行 */
function handlePaste(event: ClipboardEvent) {
  const lines = parseLines(event.clipboardData?.getData('text/plain') ?? '')
  if (props.multiline || lines.length < 2) {
    return
  }
  event.preventDefault()
  if (instance?.vnode.props?.onPasteLines) {
    emit('pasteLines', lines)
  } else {
    insert(lines.join(' '))
  }
}

/** 在光标处插入内容 */
function insert(content: string) {
  const element = inputRef.value?.input ?? inputRef.value?.textarea
  const start = element?.selectionStart ?? text.value.length
  const end = element?.selectionEnd ?? start
  handleInput(text.value.slice(0, start) + content + text.value.slice(end))
}

/** 聚焦输入框 */
function focus() {
  inputRef.value?.focus()
}

// 撤销、批量编辑等外部修改同步到输入框；自身输入不覆盖，避免吃掉末尾空格
watch(
  () => props.modelValue,
  (value) => {
    const plain = toPlainText(value)
    if (plain !== trimBlank(text.value)) {
      text.value = plain
    }
  }
)

/** 供父组件聚焦与插入引用 */
defineExpose({ focus, insert })
</script>

<template>
  <ElInput
    ref="inputRef"
    :model-value="text"
    :type="multiline ? 'textarea' : 'text'"
    :autosize="multiline"
    :rows="1"
    resize="none"
    :placeholder="placeholder"
    :aria-label="placeholder"
    @input="handleInput"
    @keydown="handleKeydown"
    @paste="handlePaste"
  />
</template>
