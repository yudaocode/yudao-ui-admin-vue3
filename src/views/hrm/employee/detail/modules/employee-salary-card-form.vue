<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeSalaryCardSaveReqVO } from '@/api/hrm/employee/salary-card'
import { getEmployeeSalaryCard, saveEmployeeSalaryCard } from '@/api/hrm/employee/salary-card'
import { AreaCascader } from '@/views/system/area/components'

defineOptions({ name: 'HrmEmployeeSalaryCardForm' })

const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<HrmEmployeeSalaryCardSaveReqVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  bankCardNumber: [
    { required: true, message: '银行卡号不能为空', trigger: 'blur' },
    { max: 64, message: '银行卡号不能超过 64 个字符', trigger: 'blur' }
  ],
  bankName: [{ max: 64, message: '银行名称不能超过 64 个字符', trigger: 'blur' }],
  bankBranchName: [{ max: 128, message: '开户支行名称不能超过 128 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 创建默认表单数据 */
function createDefaultFormData(): HrmEmployeeSalaryCardSaveReqVO {
  return {
    id: undefined,
    employeeId: undefined,
    bankCardNumber: '',
    bankAreaId: undefined,
    bankName: '',
    bankBranchName: ''
  }
}

/** 打开弹窗 */
async function open(employeeId: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.employeeId = employeeId
  formLoading.value = true
  try {
    // 获取表单数据
    const data = await getEmployeeSalaryCard(employeeId)
    formData.value = { ...createDefaultFormData(), ...(data || {}), employeeId }
  } finally {
    formLoading.value = false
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
    await saveEmployeeSalaryCard(formData.value)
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
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="编辑工资卡" width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="银行卡号" prop="bankCardNumber">
            <ElInput v-model="formData.bankCardNumber" placeholder="请输入银行卡号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户地区" prop="bankAreaId">
            <AreaCascader
              v-model="formData.bankAreaId"
              class="!w-1/1"
              placeholder="请选择开户地区"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="银行名称" prop="bankName">
            <ElInput v-model="formData.bankName" placeholder="请输入银行名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户支行" prop="bankBranchName">
            <ElInput v-model="formData.bankBranchName" placeholder="请输入开户支行" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
