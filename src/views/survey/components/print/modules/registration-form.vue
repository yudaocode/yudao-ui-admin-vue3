<!-- 打印模板：报名表 -->
<script lang="ts" setup>
import type { SurveyAnswerDetailRespVO } from '@/api/survey/answer'

import { toPlainText } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import {
  evaluateLogic,
  getAnswerableQuestions,
  parseSchema,
  readKey,
  renderPiping
} from '@/views/survey/components/schema'

import { formatAnswer, getAnswerImages } from '../utils'

defineOptions({ name: 'SurveyRegistrationForm' })
const props = defineProps<{
  resolveArea?: (code: string) => string | undefined
  answer: SurveyAnswerDetailRespVO
  title: string
}>()

const metas = computed(() => {
  const { anonymous, deptName, endTime, id, status, userName } = props.answer
  const statusName = getDictLabel(DICT_TYPE.SURVEY_ANSWER_STATUS, status)
  if (anonymous) {
    return [
      { label: '提交日期', value: formatDate(endTime) },
      { label: '状态', value: statusName }
    ]
  }
  return [
    { label: '答卷编号', value: String(id) },
    { label: '提交人', value: userName },
    { label: '部门', value: deptName },
    { label: '提交时间', value: formatDateTime(endTime) },
    { label: '状态', value: statusName }
  ].filter((item) => item.value)
})
const items = computed(() => {
  const { answers } = props.answer
  const schema = parseSchema(props.answer.schema)
  const result = evaluateLogic(schema, answers)
  // 先转义再去标签，避免答案中的尖括号被当作标签删除
  const resolveText = (text: string) =>
    toPlainText(renderPiping(text, schema, answers, result, true, props.resolveArea))
  return getAnswerableQuestions(schema)
    .filter((question) => result.visibleKeys.includes(question.key))
    .map((question) => {
      const value = readKey(answers, question.key) ?? readKey(result.formulas, question.key)
      return {
        key: question.key,
        title: resolveText(question.title),
        text: formatAnswer(question, value, { resolveArea: props.resolveArea, resolveText }),
        images: getAnswerImages(question, value)
      }
    })
})
</script>

<template>
  <article class="print-page">
    <header class="print-header">
      <h1>{{ title }}</h1>
    </header>
    <dl class="print-metas">
      <div v-for="item in metas" :key="item.label">
        <dt>{{ item.label }}</dt>
        <dd>{{ item.value }}</dd>
      </div>
    </dl>
    <table class="print-form">
      <tbody>
        <tr v-for="(item, index) in items" :key="item.key">
          <th>{{ index + 1 }}. {{ item.title }}</th>
          <td>
            <div v-if="item.text" class="print-answer">{{ item.text }}</div>
            <div v-if="item.images.length" class="print-images">
              <img v-for="url in item.images" :key="url" :src="url" alt="" />
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </article>
</template>
