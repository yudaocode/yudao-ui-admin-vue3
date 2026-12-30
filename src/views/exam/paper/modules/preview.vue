<!-- 试卷预览弹窗 -->
<script lang="ts" setup>
import type { ExamPaperPreviewRespVO } from '@/api/exam/paper'

import { getPaperPreview } from '@/api/exam/paper'
import { ExamPaperStatusEnum } from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamPaperPreview' })

const dialogVisible = ref(false)
const loading = ref(false)
const paper = ref<ExamPaperPreviewRespVO>()

/** 打开弹窗；随机大题每次随机抽题 */
async function open(id: number) {
  paper.value = undefined
  dialogVisible.value = true
  loading.value = true
  try {
    paper.value = await getPaperPreview(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 供父组件打开预览弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="试卷预览" width="900" scroll max-height="70vh">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="paper">
        <h2 class="mb-10px mt-0 text-center">
          {{ paper.name }}
          <ElTag v-if="paper.status === ExamPaperStatusEnum.DRAFT" type="info">草稿</ElTag>
        </h2>
        <div class="mb-20px flex items-center justify-center gap-20px">
          <span>总分：{{ paper.totalScore }} 分</span>
          <span>时长：{{ paper.suggestMinutes }} 分钟</span>
        </div>
        <div v-for="(section, index) in paper.sections" :key="index" class="mb-20px">
          <h3 class="mb-10px mt-20px">{{ section.title }}</h3>
          <ExamQuestionView
            v-for="question in section.questions"
            :key="question.questionId"
            class="mb-20px"
            :index="question.sort"
            :type="question.type"
            :stem="question.stem"
            :media-config="question.mediaConfig"
            :options="question.options"
            :standard-answer="question.standardAnswer"
            :score-rule="question.scoreRule"
            :analysis="question.analysis"
            :score="question.score"
          />
        </div>
      </template>
    </div>
  </Dialog>
</template>
