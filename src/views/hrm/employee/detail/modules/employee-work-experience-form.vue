<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeWorkExperienceRespVO } from '@/api/hrm/employee/work-experience'
import {
  createEmployeeWorkExperience,
  updateEmployeeWorkExperience
} from '@/api/hrm/employee/work-experience'
import { MOBILE_REGEX } from '@/utils'

defineOptions({ name: 'HrmEmployeeWorkExperienceForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<Partial<HrmEmployeeWorkExperienceRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  workUnit: [{ required: true, message: '工作单位不能为空', trigger: 'blur' }],
  postName: [{ required: true, message: '职务不能为空', trigger: 'blur' }],
  startTime: [
    {
      validator: (_rule, _value, callback) => {
        if (
          formData.value.startTime != null &&
          formData.value.endTime != null &&
          Number(formData.value.endTime) < Number(formData.value.startTime)
        ) {
          callback(new Error('结束日期不能早于开始日期'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  endTime: [
    {
      validator: (_rule, _value, callback) => {
        if (
          formData.value.startTime != null &&
          formData.value.endTime != null &&
          Number(formData.value.endTime) < Number(formData.value.startTime)
        ) {
          callback(new Error('结束日期不能早于开始日期'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  witnessPhone: [{ pattern: MOBILE_REGEX, message: '请输入正确的手机号码', trigger: 'blur' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改工作经历' : '新增工作经历')) // 弹窗的标题

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeWorkExperienceRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置表单数据
  formData.value = {
    ...formData.value,
    employeeId,
    ...row
  }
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
    if (formData.value.id) {
      await updateEmployeeWorkExperience(formData.value)
    } else {
      await createEmployeeWorkExperience(formData.value)
    }
    message.success(t('common.saveSuccess'))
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
    sort: 1
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElFormItem label="工作单位" prop="workUnit">
        <ElInput v-model="formData.workUnit" :maxlength="255" placeholder="请输入工作单位" />
      </ElFormItem>
      <ElFormItem label="职务" prop="postName">
        <ElInput v-model="formData.postName" :maxlength="255" placeholder="请输入职务" />
      </ElFormItem>
      <ElFormItem label="开始日期" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          class="!w-1/1"
          placeholder="请选择开始日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="结束日期" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          class="!w-1/1"
          placeholder="请选择结束日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="离职原因">
        <ElInput v-model="formData.reason" :maxlength="1024" placeholder="请输入离职原因" />
      </ElFormItem>
      <ElFormItem label="证明人">
        <ElInput v-model="formData.witnessName" :maxlength="255" placeholder="请输入证明人" />
      </ElFormItem>
      <ElFormItem label="证明人电话" prop="witnessPhone">
        <ElInput v-model="formData.witnessPhone" :maxlength="32" placeholder="请输入证明人电话" />
      </ElFormItem>
      <ElFormItem label="工作备注">
        <ElInput
          v-model="formData.remark"
          :maxlength="500"
          :rows="3"
          placeholder="请输入工作备注"
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="排序">
        <ElInputNumber v-model="formData.sort" :min="0" class="!w-1/1" placeholder="请输入排序" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
