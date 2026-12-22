<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeTrainingExperienceRespVO } from '@/api/hrm/employee/training-experience'
import {
  createEmployeeTrainingExperience,
  updateEmployeeTrainingExperience
} from '@/api/hrm/employee/training-experience'

defineOptions({ name: 'HrmEmployeeTrainingExperienceForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<Partial<HrmEmployeeTrainingExperienceRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  course: [{ required: true, message: '培训课程不能为空', trigger: 'blur' }],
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
  ]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改培训经历' : '新增培训经历')) // 弹窗的标题

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeTrainingExperienceRespVO) {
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
      await updateEmployeeTrainingExperience(formData.value)
    } else {
      await createEmployeeTrainingExperience(formData.value)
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
      <ElFormItem label="培训课程" prop="course">
        <ElInput v-model="formData.course" :maxlength="128" placeholder="请输入培训课程" />
      </ElFormItem>
      <ElFormItem label="培训机构">
        <ElInput
          v-model="formData.organizationName"
          :maxlength="128"
          placeholder="请输入培训机构"
        />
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
      <ElFormItem label="培训时长">
        <ElInput v-model="formData.duration" :maxlength="64" placeholder="请输入培训时长" />
      </ElFormItem>
      <ElFormItem label="培训成绩">
        <ElInput v-model="formData.result" :maxlength="64" placeholder="请输入培训成绩" />
      </ElFormItem>
      <ElFormItem label="证书名称">
        <ElInput v-model="formData.certificateName" :maxlength="128" placeholder="请输入证书名称" />
      </ElFormItem>
      <ElFormItem label="备注">
        <ElInput
          v-model="formData.remark"
          :maxlength="500"
          :rows="3"
          placeholder="请输入备注"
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
