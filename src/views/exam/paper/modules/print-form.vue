<!-- 试卷打印：随机卷每次打印随机抽题；空白卷由前端隐藏答案与解析 -->
<script lang="ts" setup>
import type { ExamPaperPreviewRespVO, ExamPaperRespVO } from '@/api/exam/paper'

import { getPaperPreview } from '@/api/exam/paper'
import {
  ExamPaperPrintWithAnswerOptions,
  ExamPaperStatusEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'
import { renderFormulasInElement } from '@/views/exam/utils'

defineOptions({ name: 'ExamPaperPrintForm' })

const dialogVisible = ref(false)
const loading = ref(false)
const paper = ref<ExamPaperRespVO>()
const withAnswer = ref(false) // 是否包含答案解析
const printData = ref<ExamPaperPreviewRespVO>()
const printButtonRef = ref<HTMLButtonElement>()
const printObj = ref({
  id: 'examPaperPrint',
  popTitle: '&nbsp',
  extraHead: '',
  zIndex: 20003
})

/** 打开弹窗 */
function open(row: ExamPaperRespVO) {
  paper.value = row
  printData.value = undefined
  withAnswer.value = false
  dialogVisible.value = true
}

/** 等待公式渲染、图片加载完成，避免打印出公式源码或空白图 */
async function waitForContent() {
  await nextTick()
  await renderFormulasInElement(document.querySelector<HTMLElement>('#examPaperPrint')!)
  const images = document.querySelectorAll<HTMLImageElement>('#examPaperPrint img')
  await Promise.all(
    [...images]
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true })
            image.addEventListener('error', resolve, { once: true })
          })
      )
  )
}

/** 简答题的留白行数，按分值估算 */
function getBlankLineCount(score: number) {
  return Math.min(15, Math.max(4, Math.ceil(score)))
}

/** 打印 */
async function handlePrint() {
  loading.value = true
  try {
    printData.value = await getPaperPreview(paper.value!.id)
    await waitForContent()
    printButtonRef.value?.click()
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="打印试卷" width="520">
    <ElForm v-loading="loading" label-width="80px">
      <ElFormItem label="试卷名称">{{ paper?.name }}</ElFormItem>
      <ElFormItem label="版本">
        <ElRadioGroup v-model="withAnswer">
          <ElRadio
            v-for="item in ExamPaperPrintWithAnswerOptions"
            :key="String(item.value)"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :loading="loading" type="primary" @click="handlePrint">打 印</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
    <!-- 打印内容 -->
    <div class="hidden">
      <button ref="printButtonRef" v-print="printObj" type="button"></button>
      <div id="examPaperPrint" class="color-#303133">
        <template v-if="printData">
          <h2 class="text-center">
            {{ printData.name }}{{ withAnswer ? '（答案）' : '' }}
            {{ printData.status === ExamPaperStatusEnum.DRAFT ? '【草稿】' : '' }}
          </h2>
          <div class="mb-12px text-center text-14px">
            总分：{{ printData.totalScore }} 分　时长：{{ printData.suggestMinutes }} 分钟
          </div>
          <div v-if="printData.remark" class="mb-12px text-14px">说明：{{ printData.remark }}</div>
          <div v-for="(section, sectionIndex) in printData.sections" :key="sectionIndex">
            <h3 class="mb-10px mt-16px">{{ section.title }}</h3>
            <div
              v-for="question in section.questions"
              :key="question.questionId"
              class="mb-14px break-inside-avoid"
            >
              <ExamQuestionView
                :index="question.sort"
                :type="question.type"
                :stem="question.stem"
                :media-config="question.mediaConfig"
                :options="question.options"
                :standard-answer="withAnswer ? question.standardAnswer : undefined"
                :score-rule="question.scoreRule"
                :analysis="withAnswer ? question.analysis : undefined"
                :score="question.score"
                :show-type="false"
              />
              <template v-if="!withAnswer">
                <div v-if="question.type === ExamQuestionTypeEnum.JUDGE" class="mt-6px"
                  >（　　）</div
                >
                <template v-if="question.type === ExamQuestionTypeEnum.ESSAY">
                  <div v-for="line in getBlankLineCount(question.score)" :key="line" class="h-28px">
                  </div>
                </template>
              </template>
            </div>
          </div>
        </template>
      </div>
    </div>
  </Dialog>
</template>
