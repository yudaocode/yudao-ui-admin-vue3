<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmAttendanceLeaveCreateReqVO } from '@/api/hrm/portal/attendance/leave'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { createMyAttendanceLeave } from '@/api/hrm/portal/attendance/leave'

defineOptions({ name: 'HrmPortalAttendanceLeaveForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formRef = ref<FormInstance>() // 表单 Ref
const formData = ref<HrmAttendanceLeaveCreateReqVO>({
  type: undefined,
  startTime: undefined,
  endTime: undefined,
  day: 1,
  reason: '',
  remark: ''
}) // 表单数据
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '请选择请假类型', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [
    { required: true, message: '请选择结束时间', trigger: 'change' },
    {
      validator: (_, value, callback) => {
        if (
          value &&
          formData.value.startTime &&
          new Date(value).getTime() <= new Date(formData.value.startTime).getTime()
        ) {
          callback(new Error('结束时间必须晚于开始时间'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  day: [{ required: true, message: '请输入请假天数', trigger: 'blur' }],
  reason: [{ required: true, message: '请输入请假事由', trigger: 'blur' }]
}) // 表单校验规则

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await createMyAttendanceLeave(formData.value)
    message.success('请假申请已提交')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    type: undefined,
    startTime: undefined,
    endTime: undefined,
    day: 1,
    reason: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="请假申请" width="600px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="请假类型" prop="type">
        <ElSelect v-model="formData.type" placeholder="请选择请假类型" clearable class="!w-100%">
          <ElOption
            v-for="item in getStringDictOptions(DICT_TYPE.HRM_ATTENDANCE_LEAVE_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开始时间" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          type="datetime"
          value-format="x"
          placeholder="请选择开始时间"
          class="!w-100%"
        />
      </ElFormItem>
      <ElFormItem label="结束时间" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          type="datetime"
          value-format="x"
          placeholder="请选择结束时间"
          class="!w-100%"
        />
      </ElFormItem>
      <ElFormItem label="请假天数" prop="day">
        <ElInputNumber
          v-model="formData.day"
          :min="0.01"
          :precision="2"
          :step="0.5"
          controls-position="right"
          placeholder="请输入请假天数"
          class="!w-100%"
        />
      </ElFormItem>
      <ElFormItem label="请假事由" prop="reason">
        <ElInput
          v-model="formData.reason"
          type="textarea"
          :rows="3"
          :maxlength="300"
          show-word-limit
          placeholder="请输入请假事由"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          :maxlength="500"
          show-word-limit
          placeholder="请输入备注"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
