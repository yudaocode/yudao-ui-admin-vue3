<!-- 账套新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsAccountSetSaveReqVO } from '@/api/fms/config/account-set'

import { createAccountSet, getAccountSet, updateAccountSet } from '@/api/fms/config/account-set'

defineOptions({ name: 'FmsAccountSetForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}账套`)
const formLoading = ref(false)
const formData = ref<FmsAccountSetSaveReqVO>(createEmptyFormData())
const formRules = reactive<FormRules>({
  companyCode: [{ required: true, message: '公司编码不能为空', trigger: 'blur' }],
  companyName: [{ required: true, message: '公司名称不能为空', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getAccountSet(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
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
    if (!formData.value.id) {
      await createAccountSet(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateAccountSet(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createEmptyFormData()
  formRef.value?.resetFields()
}

/** 创建空表单数据 */
function createEmptyFormData(): FmsAccountSetSaveReqVO {
  return {
    id: undefined,
    companyCode: '',
    companyName: '',
    companyProfile: '',
    industry: '',
    location: '',
    legalRepresentative: '',
    legalRepresentativeIdNumber: '',
    businessLicenseNumber: '',
    organizationCode: '',
    remark: '',
    contactName: '',
    officeTelephone: '',
    mobile: '',
    faxNumber: '',
    qqNumber: '',
    email: '',
    otherContact: '',
    address: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="920">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElDivider content-position="left">基本信息</ElDivider>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="公司编码" prop="companyCode">
            <ElInput v-model="formData.companyCode" maxlength="64" placeholder="请输入公司编码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="公司名称" prop="companyName">
            <ElInput v-model="formData.companyName" maxlength="255" placeholder="请输入公司名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="公司简介" prop="companyProfile">
            <ElInput
              v-model="formData.companyProfile"
              :rows="3"
              maxlength="500"
              placeholder="请输入公司简介"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="所在行业" prop="industry">
            <ElInput v-model="formData.industry" maxlength="255" placeholder="请输入所在行业" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="所在地" prop="location">
            <ElInput v-model="formData.location" maxlength="255" placeholder="请输入所在地" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="法人代表" prop="legalRepresentative">
            <ElInput
              v-model="formData.legalRepresentative"
              maxlength="255"
              placeholder="请输入法人代表"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="法人身份证号" prop="legalRepresentativeIdNumber">
            <ElInput
              v-model="formData.legalRepresentativeIdNumber"
              maxlength="255"
              placeholder="请输入法人身份证号"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="营业执照号" prop="businessLicenseNumber">
            <ElInput
              v-model="formData.businessLicenseNumber"
              maxlength="255"
              placeholder="请输入营业执照号"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="组织机构代码" prop="organizationCode">
            <ElInput
              v-model="formData.organizationCode"
              maxlength="255"
              placeholder="请输入组织机构代码"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="500"
              placeholder="请输入备注"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">联系方式</ElDivider>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="联系人" prop="contactName">
            <ElInput v-model="formData.contactName" maxlength="255" placeholder="请输入联系人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="办公电话" prop="officeTelephone">
            <ElInput
              v-model="formData.officeTelephone"
              maxlength="32"
              placeholder="请输入办公电话"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput v-model="formData.mobile" maxlength="32" placeholder="请输入手机号码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="传真号码" prop="faxNumber">
            <ElInput v-model="formData.faxNumber" maxlength="32" placeholder="请输入传真号码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="QQ 号码" prop="qqNumber">
            <ElInput v-model="formData.qqNumber" maxlength="255" placeholder="请输入 QQ 号码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model="formData.email" maxlength="255" placeholder="请输入邮箱" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="其他" prop="otherContact">
            <ElInput
              v-model="formData.otherContact"
              maxlength="255"
              placeholder="请输入其他联系方式"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="详细地址" prop="address">
            <ElInput v-model="formData.address" maxlength="255" placeholder="请输入详细地址" />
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
