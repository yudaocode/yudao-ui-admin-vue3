<!-- 修改选课学习截止时间表单 -->
<script lang="ts" setup>
import type {
  LmsEnrollmentRespVO,
  LmsEnrollmentUpdateDeadlineReqVO
} from '@/api/lms/study/enrollment'

import { updateEnrollmentDeadline } from '@/api/lms/study/enrollment'

defineOptions({ name: 'LmsEnrollmentDeadlineForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const enrollment = ref<LmsEnrollmentRespVO>() // 正在修改的选课
const formData = ref<Partial<LmsEnrollmentUpdateDeadlineReqVO>>({})

/** 打开表单 */
function open(row: LmsEnrollmentRespVO) {
  enrollment.value = row
  formData.value = { id: row.id, deadline: row.deadline }
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    await updateEnrollmentDeadline(formData.value as LmsEnrollmentUpdateDeadlineReqVO)
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改学习截止时间" width="520">
    <ElForm
      v-loading="formLoading"
      :model="formData"
      data-testid="lms-enrollment-deadline-form"
      label-width="90px"
    >
      <ElFormItem label="学员">{{ enrollment?.nickname }}</ElFormItem>
      <ElFormItem label="课程">{{ enrollment?.courseName }}</ElFormItem>
      <ElFormItem label="学习截止" prop="deadline">
        <ElDatePicker
          v-model="formData.deadline"
          class="!w-full"
          clearable
          placeholder="留空表示取消截止限制"
          type="datetime"
          value-format="x"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
