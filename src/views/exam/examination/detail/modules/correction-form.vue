<!-- 试题勘误表单：确认后执行重判，并展示重判结果 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamQuestionOptionStatRespVO } from '@/api/exam/examination/statistics'

import { createCorrection } from '@/api/exam/examination/correction'
import { getQuestionOptionStat } from '@/api/exam/examination/statistics'
import { ExamJudgeAnswerOptions, ExamQuestionTypeEnum } from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamCorrectionForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const examinationId = ref(0)
const question = ref<ExamQuestionOptionStatRespVO>()
const formData = ref({
  fullScore: false,
  value: '', // 单选、判断的答案
  values: [] as string[], // 多选的答案
  blanks: [] as string[], // 填空每个空的答案，多个答案用竖线分隔
  reason: ''
})
const formRules = reactive<FormRules>({
  value: [{ required: true, message: '新答案不能为空', trigger: 'change' }],
  values: [{ required: true, message: '新答案不能为空', trigger: 'change' }],
  blanks: [{ validator: validateBlanks, trigger: 'blur' }],
  reason: [
    { required: true, message: '勘误原因不能为空', trigger: 'blur' },
    { max: 200, message: '勘误原因长度不能超过 200 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

const isMultiple = computed(() => question.value?.questionType === ExamQuestionTypeEnum.MULTIPLE)
const isBlank = computed(() => question.value?.questionType === ExamQuestionTypeEnum.BLANK)
const choices = computed(() =>
  question.value?.questionType === ExamQuestionTypeEnum.JUDGE
    ? ExamJudgeAnswerOptions
    : (question.value?.options ?? []).map((item) => ({ label: item.key!, value: item.key! }))
)

/** 校验填空答案 */
function validateBlanks(_rule: unknown, value: string[], callback: (error?: Error) => void) {
  callback(value.some((item) => !item.trim()) ? new Error('每个空的答案不能为空') : undefined)
}

/** 打开表单 */
async function open(id: number, questionId: number) {
  examinationId.value = id
  question.value = undefined
  // TODO @AI：需要这么搞哇？agents md 里看看？
  formData.value = { fullScore: false, value: '', values: [], blanks: [], reason: '' }
  dialogVisible.value = true
  formLoading.value = true
  try {
    question.value = await getQuestionOptionStat(id, questionId)
    const standardAnswer = question.value.standardAnswer
    // TODO @AI：需要这么搞哇？agents md 里看看？
    formData.value.value = standardAnswer?.values?.[0] ?? ''
    formData.value.values = [...(standardAnswer?.values ?? [])]
    formData.value.blanks = (standardAnswer?.blanks ?? []).map((item) => item.join('|'))
    await nextTick()
    formRef.value?.clearValidate()
  } finally {
    formLoading.value = false
  }
}

/** 构建请求参数 */
function buildData() {
  const { fullScore, value, values, blanks, reason } = formData.value
  // TODO @AI：为什么这么搞噢？
  let standardAnswer
  if (!fullScore) {
    standardAnswer = isBlank.value
      ? {
          blanks: blanks.map((item) =>
            item
              .split('|')
              .map((text) => text.trim())
              .filter(Boolean)
          )
        }
      : { values: isMultiple.value ? [...values].sort() : [value] }
  }
  return {
    examinationId: examinationId.value,
    questionId: question.value!.questionId,
    fullScore,
    standardAnswer,
    reason
  }
}

/** 执行勘误 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm(
      '勘误后将按新答案重新判分已交卷的答卷，答题中的答卷交卷时按新答案判分，确认勘误吗？'
    )
  } catch {
    return
  }
  formLoading.value = true
  try {
    const data = await createCorrection(buildData())
    const summary = `重判 ${data.totalCount} 份：${data.upCount} 份分数上升，${data.downCount} 份分数下降`
    if (data.failCount > 0) {
      message.warning(`${summary}；${data.failCount} 份重判失败，请再次提交，已完成的不会重复计分`)
      return
    }
    message.success(summary)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="试题勘误" width="680">
    <div v-loading="formLoading" class="min-h-200px">
      <template v-if="question">
        <ExamQuestionView
          :standard-answer="question.standardAnswer"
          :options="question.options"
          :stem="question.stem"
          :type="question.questionType"
        />
        <ElDivider />
        <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
          <ElFormItem label="勘误方式" prop="fullScore">
            <!-- TODO @AI：类似这种，是不是有枚举？或者字典噢？或者 constants 噢？agents md 里面加下噢； -->
            <ElRadioGroup v-model="formData.fullScore">
              <ElRadio :value="false">修正答案</ElRadio>
              <ElRadio :value="true">全员满分</ElRadio>
            </ElRadioGroup>
          </ElFormItem>
          <template v-if="!formData.fullScore">
            <template v-if="isBlank">
              <ElFormItem label="新答案" prop="blanks">
                <ElInput
                  v-for="(_, index) in formData.blanks"
                  :key="index"
                  v-model="formData.blanks[index]"
                  class="mb-6px"
                  placeholder="多个可接受的答案用 | 分隔"
                >
                  <template #prepend>第 {{ index + 1 }} 空</template>
                </ElInput>
              </ElFormItem>
            </template>
            <ElFormItem v-else-if="isMultiple" label="新答案" prop="values">
              <ElCheckboxGroup v-model="formData.values">
                <ElCheckbox v-for="item in choices" :key="item.value" :value="item.value">
                  {{ item.label }}
                </ElCheckbox>
              </ElCheckboxGroup>
            </ElFormItem>
            <ElFormItem v-else label="新答案" prop="value">
              <ElRadioGroup v-model="formData.value">
                <ElRadio v-for="item in choices" :key="item.value" :value="item.value">
                  {{ item.label }}
                </ElRadio>
              </ElRadioGroup>
            </ElFormItem>
          </template>
          <ElFormItem label="勘误原因" prop="reason">
            <ElInput
              v-model="formData.reason"
              :maxlength="200"
              placeholder="请输入勘误原因"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElForm>
      </template>
    </div>
    <template #footer>
      <ElButton :disabled="formLoading || !question" type="danger" @click="submitForm">
        确认重判
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
