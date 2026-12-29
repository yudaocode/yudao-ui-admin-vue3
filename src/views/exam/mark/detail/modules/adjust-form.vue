<!-- 改分表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  ExamAnswerDetailQuestionRespVO,
  ExamMarkAdjustReqVO,
  ExamMarkAdjustRespVO
} from '@/api/exam/mark'

import { adjustScore } from '@/api/exam/mark'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

defineOptions({ name: 'ExamMarkAdjustForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const question = ref<ExamAnswerDetailQuestionRespVO>()
const defaultData: Partial<ExamMarkAdjustReqVO> = {
  answerId: undefined,
  id: undefined,
  score: undefined,
  reason: ''
}
const formData = ref<Partial<ExamMarkAdjustReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  score: [{ required: true, message: '新的得分不能为空', trigger: 'blur' }],
  reason: [
    { required: true, message: '改分原因不能为空', trigger: 'blur' },
    { min: 5, max: 255, message: '改分原因长度为 5 到 255 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(id: number, row: ExamAnswerDetailQuestionRespVO) {
  resetForm()
  question.value = row
  formData.value = { ...defaultData, answerId: id, id: row.id, score: row.finalScore }
  dialogVisible.value = true
}

/** 提示改分结果 */
function showResult(data: ExamMarkAdjustRespVO) {
  const oldStatus = getDictLabel(DICT_TYPE.EXAM_PASS_STATUS, data.oldPassStatus)
  const newStatus = getDictLabel(DICT_TYPE.EXAM_PASS_STATUS, data.newPassStatus)
  message.success(
    `总分 ${data.oldTotalScore} → ${data.newTotalScore}，考核结果 ${oldStatus} → ${newStatus}`
  )
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = await adjustScore(formData.value as ExamMarkAdjustReqVO)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
    showResult(data)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  question.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="改分" width="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="试题">第 {{ question?.sort }} 题</ElFormItem>
      <ElFormItem label="原得分">
        {{ question?.finalScore }} / {{ question?.fullScore }}
      </ElFormItem>
      <ElFormItem label="新得分" prop="score">
        <ElInputNumber
          v-model="formData.score"
          :max="question?.fullScore"
          :min="0"
          :precision="2"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="改分原因" prop="reason">
        <ElInput v-model="formData.reason" placeholder="请输入改分原因" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
