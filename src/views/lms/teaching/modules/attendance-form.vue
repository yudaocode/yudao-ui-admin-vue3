<!-- 考勤修改表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  LmsTeachingAttendanceRespVO,
  LmsTeachingAttendanceUpdateReqVO
} from '@/api/lms/teaching/schedule'

import { updateAttendance } from '@/api/lms/teaching/schedule'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'LmsTeachingAttendanceForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const nicknames = ref('') // 被修改的学员昵称，多人时使用顿号分隔
const formData = ref<Partial<LmsTeachingAttendanceUpdateReqVO>>({})
const formRules = reactive<FormRules>({
  status: [{ required: true, message: '考勤状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单；只修改一人时，回显原考勤 */
function open(scheduleId: number, rows: LmsTeachingAttendanceRespVO[]) {
  const attendance = rows.length === 1 ? rows[0] : undefined
  nicknames.value = rows.map((row) => row.nickname ?? row.userId).join('、')
  formData.value = {
    scheduleId,
    userIds: rows.map((row) => row.userId),
    status: attendance?.status || undefined,
    remark: attendance?.remark ?? ''
  }
  formRef.value?.clearValidate()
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
    await updateAttendance(formData.value as LmsTeachingAttendanceUpdateReqVO)
    message.success('操作成功')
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
  <Dialog v-model="dialogVisible" append-to-body title="修改考勤" width="480">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="学员">{{ nicknames }}</ElFormItem>
      <ElFormItem label="考勤状态" prop="status">
        <ElSelect v-model="formData.status" placeholder="请选择考勤状态">
          <ElOption
            v-for="dict in getIntDictOptions(LMS_DICT_TYPE.ATTENDANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="修正说明" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="255"
          placeholder="请输入修正说明"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
