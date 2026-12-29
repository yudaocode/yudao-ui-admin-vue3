<!-- AI 生成：描述需求并生成题目，预览微调后追加 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { useDesigner } from '../composables/use-designer'
import AiGenerate from './ai-generate.vue'

defineOptions({ name: 'SurveyDesignerAiDialog' })

defineProps<{
  surveyId: number // 问卷编号
}>()

const message = useMessage()
const { insertQuestions } = useDesigner()

const dialogVisible = ref(false)
const generateRef = ref<InstanceType<typeof AiGenerate>>()
const loading = ref(false)
const questions = shallowRef<SurveyQuestion[]>([])

/** 打开弹窗，保留上次的需求描述 */
function open() {
  questions.value = []
  dialogVisible.value = true
}

/** 追加到问卷末尾 */
function handleConfirm() {
  if (insertQuestions(questions.value)) {
    message.success(`已添加 ${questions.value.length} 项，可以按撤销恢复`)
    dialogVisible.value = false
  }
}

/** 供父组件打开 AI 生成弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    title="AI 生成题目"
    width="720"
    :destroy-on-close="false"
    @close="generateRef?.cancel()"
  >
    <AiGenerate
      ref="generateRef"
      v-model="questions"
      v-model:loading="loading"
      :survey-id="surveyId"
    />
    <template #footer>
      <ElButton type="primary" :disabled="questions.length === 0 || loading" @click="handleConfirm">
        追加到问卷末尾
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
