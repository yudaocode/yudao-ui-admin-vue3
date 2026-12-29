<!-- AI 生成题目：描述需求后一次生成，可预览微调；只返回题目，由父组件确认后写入 -->
<script lang="ts" setup>
import type { SurveyAiGenerateReqVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { aiGenerateSurvey } from '@/api/survey/survey'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

import QuestionPreview from './question-preview.vue'

defineOptions({ name: 'SurveyAiGenerate' })

const props = defineProps<{
  surveyId?: number // 问卷编号，新建问卷时为空
}>()
const questions = defineModel<SurveyQuestion[]>({ required: true })
const loading = defineModel<boolean>('loading', { default: false })

const PROMPT_MIN = 10
const PROMPT_MAX = 500
const QUESTION_MAX = 30 // 单次生成的题目上限

const formData = ref<SurveyAiGenerateReqVO>({ prompt: '' })
let controller: AbortController | undefined // 进行中的生成请求
const promptValid = computed(() => formData.value.prompt.trim().length >= PROMPT_MIN)

/** 生成题目，覆盖上次的结果；失败时保留已输入的需求与已有题目 */
async function handleGenerate() {
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  loading.value = true
  try {
    const data = await aiGenerateSurvey({ ...formData.value, id: props.surveyId }, signal)
    if (!signal.aborted) {
      questions.value = data?.questions ?? []
    }
  } catch (error) {
    if (!signal.aborted) {
      throw error
    }
  } finally {
    if (!signal.aborted) {
      loading.value = false
    }
  }
}

/** 取消进行中的生成，忽略其结果 */
function cancel() {
  controller?.abort()
  loading.value = false
}

/** 卸载 */
onBeforeUnmount(cancel)

/** 供父组件在关闭弹窗时取消生成 */
defineExpose({ cancel })
</script>

<template>
  <div v-loading="loading" class="w-full" element-loading-text="生成中，请稍候">
    <ElInput
      v-model="formData.prompt"
      type="textarea"
      :rows="4"
      :maxlength="PROMPT_MAX"
      show-word-limit
      placeholder="例如：面向新入职员工的培训满意度调查，包含讲师、内容和改进建议"
    />
    <div class="mt-8px flex items-center gap-8px">
      <ElSelect
        v-model="formData.scene"
        clearable
        placeholder="使用场景（选填）"
        aria-label="使用场景"
        class="!w-160px"
      >
        <ElOption
          v-for="dict in getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.label"
        />
      </ElSelect>
      <ElInputNumber
        v-model="formData.questionCount"
        :min="1"
        :max="QUESTION_MAX"
        :precision="0"
        controls-position="right"
        placeholder="题数（选填）"
        aria-label="题数"
        class="!w-150px"
      />
      <ElButton
        type="primary"
        plain
        class="ml-auto"
        :disabled="!promptValid || loading"
        :title="promptValid ? '' : `请用 ${PROMPT_MIN} 到 ${PROMPT_MAX} 个字符描述需求`"
        @click="handleGenerate"
      >
        {{ questions.length > 0 ? '重新生成' : '生成题目' }}
      </ElButton>
    </div>
    <template v-if="questions.length > 0">
      <div class="mb-6px mt-12px text-13px font-600">
        题目预览（{{ questions.length }}），可修改标题或移除题目
      </div>
      <ElScrollbar max-height="320px">
        <QuestionPreview v-model="questions" editable />
      </ElScrollbar>
    </template>
  </div>
</template>
