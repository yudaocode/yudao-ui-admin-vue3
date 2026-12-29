<!-- 富文本编辑：标题、说明与图文内容，可插入前面题目的答案 -->
<script lang="ts" setup>
import type { RichTextRequest } from '../composables/use-rich-text'
import type { Editor } from 'tinymce'

import { toPlainText } from '@/utils'
import { hasAttributeToken } from '@/views/survey/components/schema'

import PipingPicker from './piping-picker.vue'

defineOptions({ name: 'SurveyDesignerRichTextDialog' })

// 编辑器体积大，打开弹窗时才加载
const Tinymce = defineAsyncComponent(async () => (await import('@/components/tinymce')).Tinymce)

const PLUGINS = 'autolink image link lists table'
// 保存时会清除行内样式，不提供颜色、字号、对齐与下划线
const TOOLBAR =
  'undo redo | bold italic strikethrough | bullist numlist | link image table | removeformat'

const message = useMessage()

const dialogVisible = ref(false)
const request = shallowRef<RichTextRequest>()
const content = ref('')
const editorRef = shallowRef<Editor>()
const options = {
  menubar: false,
  setup: (editor: Editor) => {
    editorRef.value = editor
  }
}

/** 打开弹窗 */
function open(value: RichTextRequest) {
  request.value = value
  content.value = value.value ?? ''
  dialogVisible.value = true
}

/** 在光标处插入引用 */
function handleInsert(token: string) {
  editorRef.value?.insertContent(token)
}

/** 确定 */
function handleConfirm() {
  if (hasAttributeToken(content.value)) {
    message.warning('答案引用不能放在链接、图片等属性中，请移到正文')
    return
  }
  // 只剩空段落时视为没有内容
  const blank = !toPlainText(content.value) && !/<(img|table|hr)\b/i.test(content.value)
  const html = blank ? '' : content.value
  const maxLength = request.value?.maxLength
  if (maxLength && html.length > maxLength) {
    message.warning(`内容含排版共 ${html.length} 个字符，不能超过 ${maxLength} 个`)
    return
  }
  dialogVisible.value = false
  request.value?.onConfirm(html)
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="request?.title" width="760" destroy-on-close>
    <div v-if="request?.questionKey" class="mb-8px">
      <PipingPicker :question-key="request.questionKey" @select="handleInsert" />
    </div>
    <Tinymce
      v-if="dialogVisible"
      v-model="content"
      :height="360"
      :options="options"
      :plugins="PLUGINS"
      :toolbar="TOOLBAR"
      :show-image-upload="false"
    />
    <template #footer>
      <ElButton type="primary" @click="handleConfirm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
