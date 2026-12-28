<!-- TMS 货主新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsCustomerSaveReqVO } from '@/api/tms/md/customer'

import { createCustomer, getCustomer, updateCustomer } from '@/api/tms/md/customer'
import { CommonStatusEnum, DICT_TYPE, TmsSettlementMethodEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'TmsCustomerForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}货主`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsCustomerSaveReqVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  shortName: undefined,
  taxNo: undefined,
  contactName: undefined,
  contactMobile: undefined,
  settlementMethod: TmsSettlementMethodEnum.MONTHLY,
  accountPeriodDays: 30,
  creditLimit: undefined,
  principalUserId: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<TmsCustomerSaveReqVO>>({ ...defaultData }) // 授信额度在表单里以元为单位
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '货主名称不能为空', trigger: 'blur' }],
  settlementMethod: [{ required: true, message: '结算方式不能为空', trigger: 'change' }],
  accountPeriodDays: [{ required: true, message: '账期天数不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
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
    const data = await getCustomer(id)
    if (!data) {
      message.error('货主不存在')
      dialogVisible.value = false
      return
    }
    formData.value = {
      ...data,
      creditLimit: data.creditLimit == null ? undefined : fenToYuan(data.creditLimit)
    }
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
      accountPeriodDays: isMonthly.value ? formData.value.accountPeriodDays : 0,
      creditLimit:
        formData.value.creditLimit == null ? undefined : yuanToFen(formData.value.creditLimit)
    } as TmsCustomerSaveReqVO
    if (data.id) {
      await updateCustomer(data)
    } else {
      await createCustomer(data)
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
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24"><ElDivider content-position="left">基本信息</ElDivider></ElCol>
        <ElCol :span="12">
          <ElFormItem label="货主编码" prop="code">
            <ElInput v-model="formData.code" maxlength="32" placeholder="为空时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="货主名称" prop="name">
            <ElInput v-model="formData.name" maxlength="128" placeholder="请输入货主名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="简称" prop="shortName">
            <ElInput v-model="formData.shortName" maxlength="64" placeholder="请输入简称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="税号" prop="taxNo">
            <ElInput v-model="formData.taxNo" maxlength="32" placeholder="请输入税号" />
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
        <ElCol :span="12">
          <ElFormItem label="业务员" prop="principalUserId">
            <UserSelect v-model="formData.principalUserId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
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
        <ElCol :span="12">
          <ElFormItem label="授信额度(元)" prop="creditLimit">
            <ElInputNumber
              v-model="formData.creditLimit"
              :controls="false"
              :min="0"
              :precision="2"
              class="!w-1/1"
              placeholder="留空表示不控制"
            />
            <span class="text-12px text-gray-500">留空表示不控制；超额只预警，不拦截下单</span>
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
