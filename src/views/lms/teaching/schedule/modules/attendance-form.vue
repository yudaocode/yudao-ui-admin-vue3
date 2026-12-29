<!-- 考勤修改表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  LmsTeachingAttendanceRespVO,
  LmsTeachingAttendanceUpdateReqVO
} from '@/api/lms/teaching/schedule'

import { updateAttendance } from '@/api/lms/teaching/schedule'
import { cloneDeep } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'LmsTeachingAttendanceForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const nicknames = ref('') // 被修改的学员昵称，多人时使用顿号分隔
const defaultData: Partial<LmsTeachingAttendanceUpdateReqVO> = {
  scheduleId: undefined,
  userIds: [],
  status: undefined,
  remark: ''
}
const formData = ref<Partial<LmsTeachingAttendanceUpdateReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  status: [{ required: true, message: '考勤状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单；只修改一人时，回显原考勤 */
function open(scheduleId: number, rows: LmsTeachingAttendanceRespVO[]) {
  resetForm()
  const attendance = rows.length === 1 ? rows[0] : undefined
  nicknames.value = rows.map((row) => row.nickname ?? row.userId).join('、')
  formData.value.scheduleId = scheduleId
  formData.value.userIds = rows.map((row) => row.userId)
  formData.value.status = attendance?.status ?? undefined
  formData.value.remark = attendance?.remark ?? ''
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
  <Dialog v-model="dialogVisible" title="修改考勤" width="480">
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
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_ATTENDANCE_STATUS)"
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
