<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import type {
  HrmPortalEmployeeRespVO,
  HrmPortalEmployeeUpdateReqVO
} from '@/api/hrm/portal/employee'

import { EMAIL_REGEX, MOBILE_REGEX } from '@/utils'
import { DICT_TYPE, HrmEmployeeIdType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { updateEmployee } from '@/api/hrm/portal/employee'

defineOptions({ name: 'HrmPortalEmployeeForm' })

const emit = defineEmits<{
  success: []
}>() // 定义组件事件

const message = useMessage() // 消息弹窗
const { t } = useI18n()
const dialogVisible = ref(false) // 弹窗是否展示
const formLoading = ref(false) // 表单加载中
const formRef = ref<FormInstance>() // 表单 Ref
const editableFields = ref<Set<string>>(new Set()) // 允许编辑的字段
const formData = ref<Partial<HrmPortalEmployeeUpdateReqVO>>({}) // 表单数据
const formRules: FormRules = {
  name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }],
  mobile: [{ pattern: MOBILE_REGEX, message: '请输入正确的手机号码', trigger: 'blur' }],
  email: [{ pattern: EMAIL_REGEX, message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }]
}
const idTypeOptions = [
  { label: '身份证', value: HrmEmployeeIdType.ID_CARD },
  { label: '港澳通行证', value: HrmEmployeeIdType.HONG_KONG_MACAO_PASS },
  { label: '台湾通行证', value: HrmEmployeeIdType.TAIWAN_PASS },
  { label: '护照', value: HrmEmployeeIdType.PASSPORT },
  { label: '其他', value: HrmEmployeeIdType.OTHER }
]
/** 打开弹窗 */
function open(employee: Partial<HrmPortalEmployeeRespVO>, fields: HrmEmployeeFieldConfigRespVO[]) {
  editableFields.value = new Set(
    fields.filter((field) => field.editable).map((field) => field.name)
  )
  const employeeFormData: HrmPortalEmployeeUpdateReqVO = {
    name: employee.name || '',
    mobile: employee.mobile,
    country: employee.country,
    nation: employee.nation,
    idType: employee.idType,
    idNumber: employee.idNumber,
    sex: employee.sex,
    email: employee.email,
    nativePlace: employee.nativePlace,
    birthday: employee.birthday,
    address: employee.address,
    highestEducation: employee.highestEducation
  }
  formData.value = Object.fromEntries(
    Object.entries(employeeFormData).filter(([name]) => editableFields.value.has(name))
  )
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

/** 判断字段是否允许编辑 */
function isEditable(name: string) {
  return editableFields.value.has(name)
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
    await updateEmployee(formData.value)
    message.success(t('common.saveSuccess'))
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
  <Dialog v-model="dialogVisible" title="编辑我的档案" width="760px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="104px"
    >
      <ElRow :gutter="20">
        <ElCol v-if="isEditable('name')" :span="12">
          <ElFormItem label="姓名" prop="name">
            <ElInput v-model="formData.name" maxlength="255" placeholder="请输入姓名" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('mobile')" :span="12">
          <ElFormItem label="手机号" prop="mobile">
            <ElInput v-model="formData.mobile" maxlength="11" placeholder="请输入手机号" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('email')" :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model="formData.email" maxlength="255" placeholder="请输入邮箱" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('country')" :span="12">
          <ElFormItem label="国家或地区" prop="country">
            <ElInput v-model="formData.country" maxlength="64" placeholder="请输入国家或地区" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('nation')" :span="12">
          <ElFormItem label="民族" prop="nation">
            <ElInput v-model="formData.nation" maxlength="64" placeholder="请输入民族" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('idType')" :span="12">
          <ElFormItem label="证件类型" prop="idType">
            <ElSelect
              v-model="formData.idType"
              clearable
              placeholder="请选择证件类型"
              class="!w-1/1"
            >
              <ElOption
                v-for="item in idTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('idNumber')" :span="12">
          <ElFormItem label="证件号码" prop="idNumber">
            <ElInput v-model="formData.idNumber" maxlength="255" placeholder="请输入证件号码" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('sex')" :span="12">
          <ElFormItem label="性别" prop="sex">
            <ElSelect v-model="formData.sex" clearable placeholder="请选择性别" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('nativePlace')" :span="12">
          <ElFormItem label="籍贯" prop="nativePlace">
            <ElInput v-model="formData.nativePlace" maxlength="128" placeholder="请输入籍贯" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('birthday')" :span="12">
          <ElFormItem label="出生时间" prop="birthday">
            <ElDatePicker
              v-model="formData.birthday"
              type="datetime"
              value-format="x"
              placeholder="请选择出生时间"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('highestEducation')" :span="12">
          <ElFormItem label="最高学历" prop="highestEducation">
            <ElSelect
              v-model="formData.highestEducation"
              clearable
              placeholder="请选择最高学历"
              class="!w-1/1"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_EMPLOYEE_EDUCATION)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isEditable('address')" :span="24">
          <ElFormItem label="户籍地址" prop="address">
            <ElInput v-model="formData.address" maxlength="255" placeholder="请输入户籍地址" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
