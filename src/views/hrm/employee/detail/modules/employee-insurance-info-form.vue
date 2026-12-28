<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmInsuranceEmployeeInfoSaveReqVO } from '@/api/hrm/insurance/employee-info'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions } from '@/utils/dict'
import {
  getInsuranceEmployeeInfo,
  saveInsuranceEmployeeInfo
} from '@/api/hrm/insurance/employee-info'
import { InsuranceSchemeSelect } from '@/views/hrm/insurance/scheme/components'

defineOptions({ name: 'HrmEmployeeInsuranceInfoForm' })

const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<HrmInsuranceEmployeeInfoSaveReqVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  firstSocialSecurity: [
    { required: true, message: '请选择是否本地首次缴纳社保', trigger: 'change' }
  ],
  firstAccumulationFund: [
    { required: true, message: '请选择是否本地首次缴纳公积金', trigger: 'change' }
  ]
})
const formRef = ref<FormInstance>()

/** 初始化员工参保信息 */
function createDefaultFormData(): HrmInsuranceEmployeeInfoSaveReqVO {
  return {
    id: undefined,
    employeeId: undefined,
    firstSocialSecurity: false,
    firstAccumulationFund: false,
    socialSecurityNumber: '',
    accumulationFundNumber: '',
    socialSecurityStartMonth: undefined,
    schemeId: undefined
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
    const data = await getInsuranceEmployeeInfo(employeeId)
    formData.value = {
      ...createDefaultFormData(),
      ...(data || {}),
      employeeId
    }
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
    await saveInsuranceEmployeeInfo(formData.value)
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
  <Dialog v-model="dialogVisible" title="编辑社保资料" width="720">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="126px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="社保方案" prop="schemeId">
            <InsuranceSchemeSelect
              v-model="formData.schemeId"
              :clearable="false"
              placeholder="请选择方案"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="起缴月份" prop="socialSecurityStartMonth">
            <ElDatePicker
              v-model="formData.socialSecurityStartMonth"
              class="!w-1/1"
              disabled
              type="month"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="本地首次缴纳社保" prop="firstSocialSecurity">
            <ElSelect v-model="formData.firstSocialSecurity" class="!w-1/1">
              <ElOption
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="本地首次缴纳公积金" prop="firstAccumulationFund">
            <ElSelect v-model="formData.firstAccumulationFund" class="!w-1/1">
              <ElOption
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="个人社保号" prop="socialSecurityNumber">
            <ElInput v-model="formData.socialSecurityNumber" placeholder="请输入个人社保号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="个人公积金号" prop="accumulationFundNumber">
            <ElInput v-model="formData.accumulationFundNumber" placeholder="请输入个人公积金号" />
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
