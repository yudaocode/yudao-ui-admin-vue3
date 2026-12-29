<!-- 文本导入：粘贴文本解析为题目，预览后追加 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import type { TextImportError } from '../utils'

import { watchDebounced } from '@vueuse/core'

import { useDesigner } from '../composables/use-designer'
import { parseTextQuestions, TEXT_IMPORT_EXAMPLE, TEXT_IMPORT_MAX_LENGTH } from '../utils'
import QuestionPreview from './question-preview.vue'

defineOptions({ name: 'SurveyDesignerTextImportDialog' })

const message = useMessage()
const { insertQuestions } = useDesigner()

const dialogVisible = ref(false)
const text = ref('')
const questions = shallowRef<SurveyQuestion[]>([])
const errors = ref<TextImportError[]>([])
let parsedText = '' // 当前预览对应的文本

/** 打开弹窗 */
function open() {
  text.value = ''
  handleParse()
  dialogVisible.value = true
}

/** 解析文本 */
function handleParse() {
  parsedText = text.value
  const result = parseTextQuestions(text.value)
  questions.value = result.questions
  errors.value = text.value.trim() ? result.errors : []
}

/** 文本变化后重新解析；没有变化时保留预览中已移除题目的结果 */
function syncPreview() {
  if (text.value !== parsedText) {
    handleParse()
  }
}

/** 追加到问卷末尾 */
function handleConfirm() {
  syncPreview()
  if (questions.value.length === 0) {
    message.warning('没有识别到题目，请检查文本')
    return
  }
  if (insertQuestions(questions.value)) {
    message.success(`已添加 ${questions.value.length} 项，可以按撤销恢复`)
    dialogVisible.value = false
  }
}

watchDebounced(text, syncPreview, { debounce: 300 })

/** 供父组件打开文本导入弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="文本导入" width="960">
    <!-- 两列不拉伸：ElScrollbar 默认高 100%，在拉伸列中会溢出并盖住底部按钮 -->
    <div class="flex items-start gap-16px">
      <div class="min-w-0 flex-1">
        <div class="mb-6px h-24px flex items-center justify-between">
          <span class="font-600">问卷文本</span>
          <ElButton link type="primary" @click="text = TEXT_IMPORT_EXAMPLE">填入示例</ElButton>
        </div>
        <ElInput
          v-model="text"
          type="textarea"
          :rows="20"
          :maxlength="TEXT_IMPORT_MAX_LENGTH"
          placeholder="在此粘贴问卷文本。题目以序号开头，标题后可用 [单选]、[多选]、[多行文本] 等标明题型，* 表示必填；选项每行一个。"
        />
      </div>
      <div class="min-w-0 flex-1">
        <div class="mb-6px h-24px font-600 leading-24px">预览（{{ questions.length }}）</div>
        <ElAlert
          v-if="errors.length > 0"
          :title="`${errors.length} 处内容没有完全识别`"
          type="warning"
          :closable="false"
          class="!mb-8px"
        >
          <ElScrollbar max-height="80px">
            <div v-for="item in errors" :key="`${item.line}-${item.message}`">
              第 {{ item.line }} 行：{{ item.message }}
            </div>
          </ElScrollbar>
        </ElAlert>
        <ElScrollbar :height="errors.length > 0 ? '300px' : '420px'">
          <QuestionPreview v-model="questions" />
        </ElScrollbar>
      </div>
    </div>
    <template #footer>
      <ElButton type="primary" :disabled="questions.length === 0" @click="handleConfirm">
        追加到问卷末尾
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
