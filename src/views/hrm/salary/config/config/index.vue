<!-- 计薪设置页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import {
  createSalaryConfig,
  getSalaryConfig,
  updateSalaryConfig
} from '@/api/hrm/salary/config/config'
import {
  HrmSalarySocialSecurityMonthType,
  HrmSalarySocialSecurityMonthTypeOptions
} from '@/utils/constants'

defineOptions({ name: 'HrmSalaryConfigConfig' })

interface SalaryConfigFormData {
  cycleStartDay: number
  socialSecurityMonthType: number
  startYearMonth: string
}

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const loading = ref(false) // 配置加载中
const initialized = ref(false) // 是否已完成计薪初始化
const formRef = ref<FormInstance>() // 配置表单
const formData = ref<SalaryConfigFormData>({
  cycleStartDay: 1,
  socialSecurityMonthType: HrmSalarySocialSecurityMonthType.PREVIOUS_MONTH,
  startYearMonth: ''
}) // 表单数据
const formRules = reactive<FormRules>({
  cycleStartDay: [{ required: true, message: '计薪周期开始日不能为空', trigger: 'blur' }],
  socialSecurityMonthType: [
    { required: true, message: '对应社保自然月不能为空', trigger: 'change' }
  ],
  startYearMonth: [{ required: true, message: '薪资启用月份不能为空', trigger: 'change' }]
}) // 表单校验规则

/** 获得计薪周期结束日 */
function getCycleEndDay(cycleStartDay: number) {
  return cycleStartDay === 1 ? 31 : cycleStartDay - 1
}

/** 加载计薪配置 */
async function loadConfig() {
  loading.value = true
  try {
    const data = await getSalaryConfig()
    initialized.value = Boolean(data?.startYear && data?.startMonth)
    if (data) {
      formData.value = {
        cycleStartDay: data.cycleStartDay ?? 1,
        socialSecurityMonthType:
          data.socialSecurityMonthType ?? HrmSalarySocialSecurityMonthType.PREVIOUS_MONTH,
        startYearMonth:
          data.startYear && data.startMonth
            ? `${data.startYear}-${String(data.startMonth).padStart(2, '0')}`
            : ''
      }
    } else {
      formData.value = {
        cycleStartDay: 1,
        socialSecurityMonthType: HrmSalarySocialSecurityMonthType.PREVIOUS_MONTH,
        startYearMonth: ''
      }
    }
  } finally {
    loading.value = false
  }
}

/** 保存计薪配置 */
async function submitForm() {
  // 校验表单：初始化后只校验对应社保自然月
  const valid = initialized.value
    ? await formRef.value?.validateField('socialSecurityMonthType', () => undefined)
    : await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  loading.value = true
  try {
    if (initialized.value) {
      await updateSalaryConfig({
        socialSecurityMonthType: formData.value.socialSecurityMonthType
      })
      message.success(t('common.updateSuccess'))
    } else {
      const [startYear, startMonth] = formData.value.startYearMonth.split('-').map(Number)
      await createSalaryConfig({
        cycleStartDay: formData.value.cycleStartDay,
        socialSecurityMonthType: formData.value.socialSecurityMonthType,
        startYear,
        startMonth
      })
      message.success(t('common.createSuccess'))
    }
    await loadConfig()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadConfig)
</script>

<template>
  <doc-alert
    title="【薪资】计薪设置、薪资档案、月度工资、工资条"
    url="https://doc.iocoder.cn/hrm/salary/config/"
  />

  <!-- 计薪配置 -->
  <ContentWrap>
    <ElAlert
      v-if="initialized"
      title="计薪初始化已完成，仅可调整对应社保自然月。"
      type="info"
      show-icon
      :closable="false"
      class="mb-15px"
    />
    <ElForm
      ref="formRef"
      v-loading="loading"
      :model="formData"
      :rules="formRules"
      label-width="132px"
      class="max-w-900px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="计薪周期开始日" prop="cycleStartDay">
            <ElInputNumber
              v-model="formData.cycleStartDay"
              :disabled="initialized"
              :min="1"
              :max="31"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="工资周期结束日">
            <ElInputNumber
              :model-value="getCycleEndDay(formData.cycleStartDay)"
              disabled
              :min="1"
              :max="31"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow v-if="!initialized" :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="薪资启用月份" prop="startYearMonth">
            <ElDatePicker
              v-model="formData.startYearMonth"
              :disabled="initialized"
              type="month"
              value-format="YYYY-MM"
              placeholder="请选择月份"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="对应社保自然月" prop="socialSecurityMonthType">
        <ElRadioGroup v-model="formData.socialSecurityMonthType">
          <ElRadio
            v-for="item in HrmSalarySocialSecurityMonthTypeOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem>
        <ElButton
          type="primary"
          :disabled="loading"
          @click="submitForm"
          v-hasPermi="['hrm:salary:config:update']"
        >
          <Icon icon="ep:check" class="mr-5px" /> 保存
        </ElButton>
        <ElButton @click="loadConfig"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
</template>
