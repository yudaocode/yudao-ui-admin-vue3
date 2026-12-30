<!-- 试题勘误表单：确认后执行重判，并展示重判结果 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamQuestionOptionStatRespVO } from '@/api/exam/examination/statistics'

import { getQuestionOptionStat } from '@/api/exam/examination/statistics'
import { createCorrection } from '@/api/exam/mark'
import { cloneDeep } from '@/utils'
import {
  ExamCorrectionFullScoreOptions,
  ExamJudgeAnswerOptions,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamCorrectionForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const examinationId = ref(0)
const question = ref<ExamQuestionOptionStatRespVO>()
const defaultData = {
  fullScore: false,
  answers: [] as string[], // 新答案：选择题为选项标识；填空题为每个空的答案，多个答案用竖线分隔
  reason: ''
}
const formData = ref(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  answers: [
    { required: true, message: '新答案不能为空', trigger: 'change' },
    {
      validator: (_rule, value: string[], callback) =>
        callback(
          value.some((item) => !item.split('|').some((text) => text.trim()))
            ? new Error('每个空至少填写 1 个答案')
            : undefined
        ),
      trigger: 'blur'
    }
  ],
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

/** 打开表单 */
async function open(id: number, questionId: number) {
  resetForm()
  examinationId.value = id
  dialogVisible.value = true
  formLoading.value = true
  try {
    question.value = await getQuestionOptionStat(id, questionId)
    const { values = [], blanks = [] } = question.value.standardAnswer ?? {}
    formData.value.answers = isBlank.value ? blanks.map((item) => item.join('|')) : [...values]
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 构建修正后的答案 */
function buildStandardAnswer() {
  const { answers } = formData.value
  if (isBlank.value) {
    return {
      blanks: answers.map((item) =>
        item
          .split('|')
          .map((text) => text.trim())
          .filter(Boolean)
      )
    }
  }
  return {
    values: [...answers].sort()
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
    // 提交请求
    const data = await createCorrection({
      ...formData.value,
      examinationId: examinationId.value,
      questionId: question.value!.questionId,
      standardAnswer: formData.value.fullScore ? undefined : buildStandardAnswer()
    })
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

/** 重置表单 */
function resetForm() {
  question.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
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
          :media-config="question.mediaConfig"
          :type="question.questionType"
        />
        <ElDivider />
        <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
          <ElFormItem label="勘误方式" prop="fullScore">
            <ElRadioGroup v-model="formData.fullScore">
              <ElRadio
                v-for="item in ExamCorrectionFullScoreOptions"
                :key="String(item.value)"
                :value="item.value"
              >
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
          <ElFormItem v-if="!formData.fullScore" label="新答案" prop="answers">
            <template v-if="isBlank">
              <ElInput
                v-for="(_, index) in formData.answers"
                :key="index"
                v-model="formData.answers[index]"
                class="mb-6px"
                placeholder="多个可接受的答案用 | 分隔"
              >
                <template #prepend>第 {{ index + 1 }} 空</template>
              </ElInput>
            </template>
            <ElCheckboxGroup v-else-if="isMultiple" v-model="formData.answers">
              <ElCheckbox v-for="item in choices" :key="item.value" :value="item.value">
                {{ item.label }}
              </ElCheckbox>
            </ElCheckboxGroup>
            <ElRadioGroup v-else v-model="formData.answers[0]">
              <ElRadio v-for="item in choices" :key="item.value" :value="item.value">
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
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
