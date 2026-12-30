<!-- 单课程批量指派学员表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsEnrollmentAssignReqVO } from '@/api/lms/study/enrollment'

import { assignCourseUsers } from '@/api/lms/study/enrollment'
import { cloneDeep } from '@/utils'
import { LmsCourseStatusEnum } from '@/utils/constants'
import { CourseSelect } from '@/views/lms/course/components'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'LmsAssignCourseForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const courseLocked = ref(false) // 从指定课程打开时锁定课程
const defaultData: Partial<LmsEnrollmentAssignReqVO> = {
  courseId: undefined,
  userIds: [],
  deadline: undefined
}
const formData = ref<Partial<LmsEnrollmentAssignReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  courseId: [{ required: true, message: '课程不能为空', trigger: 'change' }],
  userIds: [{ required: true, type: 'array', min: 1, message: '学员不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单；传入课程时自动选中并锁定 */
function open(courseId?: number) {
  resetForm()
  formData.value.courseId = courseId
  courseLocked.value = !!courseId
  dialogVisible.value = true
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
    const count = await assignCourseUsers(formData.value as LmsEnrollmentAssignReqVO)
    message.success(`已指派 ${count} 名学员`)
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="指派学员" width="560">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-assign-course-form"
      label-width="100px"
    >
      <ElFormItem label="课程" prop="courseId">
        <CourseSelect
          v-model="formData.courseId"
          :disabled="courseLocked"
          :status="LmsCourseStatusEnum.PUBLISHED"
          class="!w-full"
          placeholder="请选择已发布的课程"
        />
      </ElFormItem>
      <ElFormItem label="学员" prop="userIds">
        <UserSelect
          v-model="formData.userIds"
          class="!w-full"
          multiple
          placeholder="请选择学员（支持多选）"
        />
      </ElFormItem>
      <ElFormItem label="学习截止" prop="deadline">
        <ElDatePicker
          v-model="formData.deadline"
          class="!w-full"
          clearable
          placeholder="留空表示不限"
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
