<!-- 合同配置页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { CrmContractConfigRespVO } from '@/api/crm/contract/config'

import { getContractConfig, saveContractConfig } from '@/api/crm/contract/config'
import { CardTitle } from '@/components/card'

defineOptions({ name: 'CrmContractConfig' })

const message = useMessage()
const { t } = useI18n()

const formLoading = ref(false)
const formData = ref<CrmContractConfigRespVO>({
  notifyEnabled: false,
  notifyDays: undefined
})
const formRules = reactive({})
const formRef = ref<FormInstance>()

/** 加载合同配置 */
async function getConfig() {
  try {
    formLoading.value = true
    const data = await getContractConfig()
    if (data === null) {
      return
    }
    formData.value = data
  } finally {
    formLoading.value = false
  }
}

/** 保存合同配置 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  const days: (number | undefined)[] = []
  if (formData.value.notifyEnabled) {
    days.push(formData.value.notifyDays)
  }
  if (days.some((day) => !Number.isInteger(day) || Number(day) < 0)) {
    message.warning('请填写非负整数天数')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as CrmContractConfigRespVO
    await saveContractConfig(data)
    message.success(t('common.updateSuccess'))
    await getConfig()
    formLoading.value = false
  } finally {
    formLoading.value = false
  }
}

/** 关闭提前提醒时，清空提醒天数 */
function handleNotifyEnabledChange() {
  if (!formData.value.notifyEnabled) {
    formData.value.notifyDays = undefined
  }
}

/** 初始化 */
onMounted(getConfig)
</script>

<template>
  <DocAlert title="【合同】合同管理、合同提醒" url="https://doc.iocoder.cn/crm/contract/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <ContentWrap>
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="160px"
      v-loading="formLoading"
    >
      <el-card shadow="never">
        <!-- 操作 -->
        <template #header>
          <div class="flex items-center justify-between">
            <CardTitle title="合同配置设置" />
            <el-button
              type="primary"
              @click="submitForm"
              v-hasPermi="['crm:contract-config:update']"
            >
              保存
            </el-button>
          </div>
        </template>
        <!-- 表单 -->
        <el-form-item label="提前提醒设置" prop="notifyEnabled">
          <el-radio-group
            v-model="formData.notifyEnabled"
            @change="handleNotifyEnabledChange"
            class="ml-4"
          >
            <el-radio :value="false" size="large">不提醒</el-radio>
            <el-radio :value="true" size="large">提醒</el-radio>
          </el-radio-group>
        </el-form-item>
        <div v-if="formData.notifyEnabled">
          <el-form-item>
            提前
            <el-input-number class="mx-2" v-model="formData.notifyDays" :min="0" :precision="0" />
            天提醒
          </el-form-item>
        </div>
      </el-card>
    </el-form>
  </ContentWrap>
</template>
