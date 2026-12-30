<!-- 试题详情弹窗 -->
<script lang="ts" setup>
import type { ExamQuestionRespVO, ExamQuestionStatRespVO } from '@/api/exam/question'

import { getQuestion, getQuestionStat } from '@/api/exam/question'
import { DICT_TYPE, ExamPartialScoreModeOptions, ExamQuestionTypeEnum } from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamQuestionDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const question = ref<ExamQuestionRespVO>()
const stat = ref<ExamQuestionStatRespVO>()
const ruleText = computed(() => {
  const rule = question.value?.scoreRule
  switch (question.value?.type) {
    case ExamQuestionTypeEnum.MULTIPLE: {
      const mode = ExamPartialScoreModeOptions.find((item) => item.value === rule?.partialScoreMode)
      return `${mode?.label ?? '漏选不得分'}，有错选时不得分`
    }
    case ExamQuestionTypeEnum.BLANK: {
      return [
        rule?.blankOrdered === false ? '不要求顺序' : '按空位顺序匹配',
        rule?.ignoreCase === false ? '区分大小写' : '忽略大小写',
        rule?.blankContain ? '包含匹配' : '精确匹配',
        rule?.blankWeights?.length ? '按填对的空位权重得分' : '按填对的空数得分'
      ].join('，')
    }
    case ExamQuestionTypeEnum.ESSAY: {
      if (!rule?.keywordAutoScore) {
        return '人工阅卷'
      }
      return `按命中的关键词${rule.keywordWeights?.length ? '权重' : '比例'}自动判分`
    }
    default: {
      return '完全正确得满分'
    }
  }
})
const rightRate = computed(() =>
  stat.value?.answerCount
    ? `${((stat.value.rightCount / stat.value.answerCount) * 100).toFixed(1)}%`
    : ''
)

/** 打开弹窗 */
async function open(id: number) {
  question.value = undefined
  stat.value = undefined
  dialogVisible.value = true
  loading.value = true
  try {
    const [questionData, statData] = await Promise.all([getQuestion(id), getQuestionStat(id)])
    if (!questionData) {
      message.warning('试题不存在或已删除')
      dialogVisible.value = false
      return
    }
    question.value = questionData
    stat.value = statData
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="试题详情" width="860">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="question">
        <ExamQuestionView
          :type="question.type"
          :stem="question.stem"
          :media-config="question.mediaConfig"
          :options="question.options"
          :standard-answer="question.standardAnswer"
          :score-rule="question.scoreRule"
          :analysis="question.analysis"
          :score="question.defaultScore"
        />
        <ElDescriptions :column="2" border class="mt-20px">
          <ElDescriptionsItem label="题库">{{ question.bankName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="知识点">{{ question.knowledgeName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="难度">
            <DictTag :type="DICT_TYPE.EXAM_QUESTION_DIFFICULTY" :value="question.difficulty" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="question.status" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="判分规则" :span="2">{{ ruleText }}</ElDescriptionsItem>
        </ElDescriptions>
        <!-- 使用与作答统计 -->
        <ElDescriptions v-if="stat" :column="2" border class="mt-20px" title="使用统计">
          <ElDescriptionsItem label="使用试卷">{{ stat.paperCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="作答人次">{{ stat.answerCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="正确率">{{ rightRate }}</ElDescriptionsItem>
          <ElDescriptionsItem label="部分正确">{{ stat.partialCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="错题本收录">{{ stat.wrongUserCount }} 人</ElDescriptionsItem>
        </ElDescriptions>
      </template>
    </div>
  </Dialog>
</template>
