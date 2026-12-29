<!-- 批量编辑：一行一项 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyDesignerLinesDialog' })

/** 打开参数 */
interface LinesOptions {
  title: string // 弹窗标题
  text: string // 当前内容
  tip: string // 填写说明
  onConfirm: (text: string) => boolean | void // 确定后的回调，返回 false 时不关闭弹窗
}

const dialogVisible = ref(false)
const options = shallowRef<LinesOptions>()
const text = ref('')

/** 打开弹窗 */
function open(value: LinesOptions) {
  options.value = value
  text.value = value.text
  dialogVisible.value = true
}

/** 在级联等缩进文本中，Tab 用于缩进 */
function handleTab(event: KeyboardEvent | Event) {
  const element = event.target as HTMLTextAreaElement
  const { selectionStart, selectionEnd } = element
  text.value = `${text.value.slice(0, selectionStart)}  ${text.value.slice(selectionEnd)}`
  nextTick(() => element.setSelectionRange(selectionStart + 2, selectionStart + 2))
}

/** 确定 */
function handleConfirm() {
  if (options.value?.onConfirm(text.value) !== false) {
    dialogVisible.value = false
  }
}

/** 供父组件打开批量编辑弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="options?.title" width="520">
    <div class="mb-8px text-12px leading-20px text-[var(--el-text-color-secondary)]">
      {{ options?.tip }}
    </div>
    <ElInput v-model="text" type="textarea" :rows="14" @keydown.tab.exact.prevent="handleTab" />
    <template #footer>
      <ElButton type="primary" @click="handleConfirm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
