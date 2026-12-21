<!-- 客户公海规则设置页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmCustomerPoolConfigRespVO } from '@/api/crm/customer/pool-config'

import { getCustomerPoolConfig, saveCustomerPoolConfig } from '@/api/crm/customer/pool-config'
import { CardTitle } from '@/components/card'

defineOptions({ name: 'CrmCustomerPoolConfig' })

const message = useMessage()
const { t } = useI18n()

const formLoading = ref(false)
const formData = ref<CrmCustomerPoolConfigRespVO>({
  enabled: false,
  contactExpireDays: undefined,
  dealExpireDays: undefined,
  notifyEnabled: false,
  notifyDays: undefined
})
const formRules = reactive<FormRules>({
  enabled: [{ required: true, message: '是否启用客户公海不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 加载公海配置 */
async function getConfig() {
  try {
    formLoading.value = true
    const data = await getCustomerPoolConfig()
    if (data === null) {
      return
    }
    formData.value = data
  } finally {
    formLoading.value = false
  }
}

/** 保存公海配置 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const days = formData.value.enabled
    ? [formData.value.contactExpireDays, formData.value.dealExpireDays]
    : []
  if (formData.value.notifyEnabled) {
    days.push(formData.value.notifyDays)
  }
  if (days.some((day) => !Number.isInteger(day) || Number(day) < 0)) {
    message.warning('请填写非负整数天数')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as CrmCustomerPoolConfigRespVO
    await saveCustomerPoolConfig(data)
    message.success(t('common.updateSuccess'))
    await getConfig()
    formLoading.value = false
  } finally {
    formLoading.value = false
  }
}

/** 切换是否启用公海规则 */
function handleEnabledChange() {
  if (!formData.value.enabled) {
    formData.value.contactExpireDays = undefined
    formData.value.dealExpireDays = undefined
    formData.value.notifyEnabled = false
    formData.value.notifyDays = undefined
  }
}

/** 切换是否提前提醒 */
function handleNotifyEnabledChange() {
  if (!formData.value.notifyEnabled) {
    formData.value.notifyDays = undefined
  }
}

/** 初始化 */
onMounted(getConfig)
</script>

<template>
  <DocAlert title="【客户】客户管理、公海客户" url="https://doc.iocoder.cn/crm/customer/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <ContentWrap>
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="160px"
      v-loading="formLoading"
    >
      <ElCard shadow="never">
        <!-- 操作 -->
        <template #header>
          <div class="flex items-center justify-between">
            <CardTitle title="客户公海规则设置" />
            <ElButton
              type="primary"
              @click="submitForm"
              v-hasPermi="['crm:customer-pool-config:update']"
            >
              保存
            </ElButton>
          </div>
        </template>
        <!-- 表单 -->
        <ElFormItem label="客户公海规则设置" prop="enabled">
          <ElRadioGroup v-model="formData.enabled" @change="handleEnabledChange" class="ml-4">
            <ElRadio :value="false" size="large">不启用</ElRadio>
            <ElRadio :value="true" size="large">启用</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <div v-if="formData.enabled">
          <ElFormItem>
            <ElInputNumber
              class="mr-2"
              v-model="formData.contactExpireDays"
              :min="0"
              :precision="0"
            />
            天不跟进或
            <ElInputNumber class="mx-2" v-model="formData.dealExpireDays" :min="0" :precision="0" />
            天未成交
          </ElFormItem>
          <ElFormItem label="提前提醒设置" prop="notifyEnabled">
            <ElRadioGroup
              v-model="formData.notifyEnabled"
              @change="handleNotifyEnabledChange"
              class="ml-4"
            >
              <ElRadio :value="false" size="large">不提醒</ElRadio>
              <ElRadio :value="true" size="large">提醒</ElRadio>
            </ElRadioGroup>
          </ElFormItem>
          <div v-if="formData.notifyEnabled">
            <ElFormItem>
              提前
              <ElInputNumber class="mx-2" v-model="formData.notifyDays" :min="0" :precision="0" />
              天提醒
            </ElFormItem>
          </div>
        </div>
      </ElCard>
    </ElForm>
  </ContentWrap>
</template>
