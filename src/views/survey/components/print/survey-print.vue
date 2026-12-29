<!-- 问卷打印：渲染模板后在独立文档中打印 -->
<script lang="ts" setup>
import type { AnswerPrintData, StatisticPrintData } from './types'

import EvaluationReport from './modules/evaluation-report.vue'
import RegistrationForm from './modules/registration-form.vue'
import StatisticReport from './modules/statistic-report.vue'
import { printElement, removeFrame } from './print'

defineOptions({ name: 'SurveyPrint' })

const message = useMessage()

let printSeq = 0 // 打印序号，只有最后一次打印可以清理模板
const contentRef = ref<HTMLElement>()
const statisticData = shallowRef<StatisticPrintData>()
const answerData = shallowRef<AnswerPrintData>()

/** 打印当前模板，结束后卸载 */
async function handlePrint(title: string) {
  const seq = ++printSeq
  await nextTick()
  if (seq !== printSeq) {
    return
  }
  try {
    if (contentRef.value) {
      await printElement(contentRef.value, title)
    }
  } finally {
    if (seq === printSeq) {
      statisticData.value = undefined
      answerData.value = undefined
    }
  }
}

/** 打印统计报告 */
function printStatistic(data: StatisticPrintData) {
  statisticData.value = data
  answerData.value = undefined
  return handlePrint(`${data.title}-统计报告`)
}

/** 逐份打印答卷 */
async function printAnswers(data: AnswerPrintData) {
  if (data.answers.length === 0) {
    message.warning('没有可以打印的答卷')
    return
  }
  answerData.value = data
  statisticData.value = undefined
  await handlePrint(`${data.title}-${data.template === 'evaluation' ? '测评报告' : '报名表'}`)
}

/** 组件卸载时，中止自己准备中的打印 */
onBeforeUnmount(() => {
  printSeq++
  if (statisticData.value || answerData.value) {
    removeFrame()
  }
})

/** 供父组件打印统计报告与答卷 */
defineExpose({ printAnswers, printStatistic })
</script>

<template>
  <Teleport to="body">
    <div v-if="statisticData || answerData" class="survey-print-host" aria-hidden="true">
      <div ref="contentRef" class="survey-print">
        <StatisticReport v-if="statisticData" :data="statisticData" />
        <template v-else-if="answerData">
          <template v-for="answer in answerData.answers" :key="answer.id">
            <EvaluationReport
              v-if="answerData.template === 'evaluation'"
              :answer="answer"
              :title="answerData.title"
            />
            <RegistrationForm
              v-else
              :answer="answer"
              :title="answerData.title"
              :resolve-area="answerData.resolveArea"
            />
          </template>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss">
@use './print.scss';
</style>
