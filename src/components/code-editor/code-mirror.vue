<script lang="ts" setup>
import CodeMirror from 'codemirror'
import 'codemirror/lib/codemirror.css'
import 'codemirror/theme/idea.css'
import 'codemirror/theme/material-palenight.css'
// 语言模式：htmlmixed 连带 xml、javascript、css；clike 含 Java
import 'codemirror/mode/javascript/javascript'
import 'codemirror/mode/xml/xml'
import 'codemirror/mode/htmlmixed/htmlmixed'
import 'codemirror/mode/clike/clike'
import 'codemirror/mode/sql/sql'
import { useResizeObserver } from '@vueuse/core'

import { useAppStore } from '@/store/modules/app'

defineOptions({ name: 'CodeMirrorEditor' })

const props = defineProps<{
  value: string
  mode: string
  readonly: boolean
  errorIndex?: number // JSON 解析出错的字符位置，标出该处
}>()
const emit = defineEmits<{ change: [value: string] }>()

const appStore = useAppStore()
const containerRef = ref<HTMLElement>()

let editor: CodeMirror.Editor | undefined
let errorMark: CodeMirror.TextMarker | undefined

/** 按明暗主题取 CodeMirror 主题 */
function getTheme() {
  return appStore.getIsDark ? 'material-palenight' : 'idea'
}

/** 标出 JSON 解析出错的位置：位置在末尾时标最后一个字符 */
function markError() {
  errorMark?.clear()
  errorMark = undefined
  const index = props.errorIndex
  const length = editor?.getValue().length ?? 0
  if (!editor || index === undefined || length === 0) {
    return
  }
  const start = Math.min(index, length - 1)
  errorMark = editor.markText(editor.posFromIndex(start), editor.posFromIndex(start + 1), {
    className: 'code-editor-json-error'
  })
}

watch(
  () => props.value,
  (value) => {
    if (!editor || editor.getValue() === value) {
      return
    }
    editor.setValue(value)
    markError()
  }
)

watch(
  () => props.mode,
  (mode) => editor?.setOption('mode', mode)
)

watch(
  () => props.readonly,
  (readOnly) => editor?.setOption('readOnly', readOnly)
)

watch(() => props.errorIndex, markError)

watch(
  () => appStore.getIsDark,
  () => editor?.setOption('theme', getTheme())
)

/** 初始化 */
onMounted(() => {
  if (!containerRef.value) {
    return
  }
  editor = CodeMirror(containerRef.value, {
    value: props.value,
    mode: props.mode,
    readOnly: props.readonly,
    theme: getTheme(),
    tabSize: 2,
    lineNumbers: true,
    lineWrapping: true
  })
  editor.on('change', (instance, change) => {
    // 外部赋值（setValue）不回写
    if (change.origin === 'setValue') {
      return
    }
    emit('change', instance.getValue())
  })
  markError()
})

// 容器尺寸变化（含所在标签页从隐藏切到显示）时重新测量，避免行号和内容错位
useResizeObserver(containerRef, () => editor?.refresh())

/** 卸载 */
onBeforeUnmount(() => {
  errorMark?.clear()
  editor = undefined
})
</script>

<template>
  <div ref="containerRef" class="code-mirror w-full h-full"></div>
</template>

<style lang="scss" scoped>
.code-mirror :deep(.CodeMirror) {
  height: 100%;
  font-size: 13px;
}

.code-mirror :deep(.code-editor-json-error) {
  text-decoration: wavy underline var(--el-color-danger);
  background-color: var(--el-color-danger-light-8);
}
</style>
