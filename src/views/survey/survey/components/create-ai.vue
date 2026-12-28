<!-- 创建问卷：AI 先生成大纲，确认后再生成题目 -->
<script lang="ts" setup>
import type { SurveyAiOutlineVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { aiGenerateSurvey } from '@/api/survey/survey'
import { toPlainText } from '@/utils'

defineOptions({ name: 'SurveyCreateAi' })
const questions = defineModel<SurveyQuestion[]>({ required: true })

const message = useMessage()

const loading = ref(false)
const prompt = ref('')
const outlines = ref<SurveyAiOutlineVO[]>([])
const promptValid = computed(() => {
  const length = prompt.value.trim().length
  return length >= 10 && length <= 500
})

/** 生成大纲；失败时保留已输入的需求 */
async function handleGenerateOutline() {
  if (!promptValid.value) {
    message.warning('请用 10 到 500 个字符描述问卷需求')
    return
  }
  loading.value = true
  try {
    const data = await aiGenerateSurvey({ stage: 'OUTLINE', prompt: prompt.value })
    outlines.value = data.outlines ?? []
    questions.value = []
    if (outlines.value.length === 0) {
      message.warning('没有生成大纲，请补充需求后重试')
    }
  } finally {
    loading.value = false
  }
}

/** 按大纲生成题目 */
async function handleGenerateQuestions() {
  if (outlines.value.some((item) => !item.title.trim())) {
    message.warning('大纲标题不能为空')
    return
  }
  loading.value = true
  try {
    const data = await aiGenerateSurvey({
      stage: 'QUESTIONS',
      prompt: prompt.value,
      outlines: outlines.value
    })
    questions.value = data.questions ?? []
    if (questions.value.length === 0) {
      message.warning('没有生成题目，请调整大纲后重试')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-loading="loading" class="w-full" element-loading-text="生成中，请稍候">
    <ElInput
      v-model="prompt"
      type="textarea"
      :rows="3"
      maxlength="500"
      show-word-limit
      placeholder="例如：面向新入职员工的培训满意度调查，约 10 题，包含讲师、内容和改进建议"
    />
    <div class="mt-8px flex justify-end">
      <ElButton :disabled="!promptValid" @click="handleGenerateOutline">
        {{ outlines.length > 0 ? '重新生成大纲' : '生成大纲' }}
      </ElButton>
    </div>
    <template v-if="outlines.length > 0 && questions.length === 0">
      <div class="mb-6px text-13px font-600">大纲（可修改）</div>
      <ElScrollbar max-height="240px">
        <div
          v-for="(item, index) in outlines"
          :key="index"
          class="mb-6px flex items-center gap-8px"
        >
          <span class="w-22px text-right tabular-nums">{{ index + 1 }}</span>
          <ElInput v-model="item.title" maxlength="200" />
          <ElButton link type="danger" title="移除" @click="outlines.splice(index, 1)">
            <Icon icon="ep:close" />
          </ElButton>
        </div>
      </ElScrollbar>
      <div class="mt-8px flex justify-end">
        <ElButton type="primary" @click="handleGenerateQuestions">按大纲生成题目</ElButton>
      </div>
    </template>
    <template v-else-if="questions.length > 0">
      <div class="mb-6px flex items-center justify-between">
        <span class="text-13px font-600">已生成 {{ questions.length }} 题</span>
        <ElButton link type="primary" @click="questions = []">返回修改大纲</ElButton>
      </div>
      <ElScrollbar max-height="240px">
        <div
          v-for="(item, index) in questions"
          :key="item.key"
          class="flex gap-8px border-b border-[var(--el-border-color-lighter)] py-6px text-13px leading-20px"
        >
          <span class="tabular-nums">{{ index + 1 }}.</span>
          <div class="min-w-0">
            <div>{{ toPlainText(item.title) }}</div>
            <div v-if="item.options?.length" class="text-[var(--el-text-color-secondary)]">
              {{ item.options.map((option) => toPlainText(option.label)).join(' / ') }}
            </div>
          </div>
        </div>
      </ElScrollbar>
    </template>
  </div>
</template>
