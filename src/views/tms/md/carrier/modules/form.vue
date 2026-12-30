<!-- TMS 承运商新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsCarrierSaveReqVO } from '@/api/tms/md/carrier'

import { createCarrier, getCarrier, updateCarrier } from '@/api/tms/md/carrier'
import { DICT_TYPE, TmsSettlementMethodEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'TmsCarrierForm' })

const CARRIER_TYPE_COMPANY = 1 // 企业承运商，字典 tms_carrier_type

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}承运商`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsCarrierSaveReqVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  carrierType: CARRIER_TYPE_COMPANY,
  taxNo: undefined,
  contactName: undefined,
  contactMobile: undefined,
  settlementMethod: TmsSettlementMethodEnum.MONTHLY,
  accountPeriodDays: 30,
  bankAccountName: undefined,
  bankName: undefined,
  bankAccount: undefined,
  remark: undefined
}
const formData = ref<Partial<TmsCarrierSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '承运商名称不能为空', trigger: 'blur' }],
  carrierType: [{ required: true, message: '类型不能为空', trigger: 'change' }],
  contactName: [{ required: true, message: '联系人不能为空', trigger: 'blur' }],
  contactMobile: [{ required: true, message: '联系手机不能为空', trigger: 'blur' }],
  settlementMethod: [{ required: true, message: '结算方式不能为空', trigger: 'change' }],
  accountPeriodDays: [{ required: true, message: '账期天数不能为空', trigger: 'blur' }]
})
const isMonthly = computed(
  () => formData.value.settlementMethod === TmsSettlementMethodEnum.MONTHLY
)

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getCarrier(id)
    if (!data) {
      message.error('承运商不存在')
      dialogVisible.value = false
      return
    }
    formData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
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
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      accountPeriodDays: isMonthly.value ? formData.value.accountPeriodDays : 0
    } as TmsCarrierSaveReqVO
    if (data.id) {
      await updateCarrier(data)
    } else {
      await createCarrier(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  nextTick(() => formRef.value?.clearValidate())
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="800px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24"><ElDivider content-position="left">基本信息</ElDivider></ElCol>
        <ElCol :span="12">
          <ElFormItem label="承运商编码" prop="code">
            <ElInput v-model="formData.code" maxlength="32" placeholder="为空时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="承运商名称" prop="name">
            <ElInput v-model="formData.name" maxlength="128" placeholder="请输入承运商名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="类型" prop="carrierType">
            <ElRadioGroup v-model="formData.carrierType">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CARRIER_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="信用代码" prop="taxNo">
            <ElInput v-model="formData.taxNo" maxlength="32" placeholder="个体可不填" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系人" prop="contactName">
            <ElInput v-model="formData.contactName" maxlength="64" placeholder="请输入联系人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系手机" prop="contactMobile">
            <ElInput v-model="formData.contactMobile" maxlength="20" placeholder="请输入联系手机" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24"><ElDivider content-position="left">结算信息</ElDivider></ElCol>
        <ElCol :span="12">
          <ElFormItem label="结算方式" prop="settlementMethod">
            <ElSelect
              v-model="formData.settlementMethod"
              class="w-1/1"
              placeholder="请选择结算方式"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_SETTLEMENT_METHOD)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isMonthly" :span="12">
          <ElFormItem label="账期天数" prop="accountPeriodDays">
            <ElInputNumber
              v-model="formData.accountPeriodDays"
              :max="365"
              :min="1"
              :precision="0"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24"><ElDivider content-position="left">收款账户</ElDivider></ElCol>
        <ElCol :span="12">
          <ElFormItem label="收款户名" prop="bankAccountName">
            <ElInput
              v-model="formData.bankAccountName"
              maxlength="128"
              placeholder="请输入收款户名"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开户行" prop="bankName">
            <ElInput v-model="formData.bankName" maxlength="128" placeholder="请输入开户行" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="收款账号" prop="bankAccount">
            <ElInput v-model="formData.bankAccount" maxlength="64" placeholder="请输入收款账号" />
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
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
