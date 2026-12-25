<script lang="ts" setup>
import type { HrmInsuranceEmployeeInfoRespVO } from '@/api/hrm/insurance/employee-info'
import { getInsuranceEmployeeInfo } from '@/api/hrm/insurance/employee-info'
import { formatHrmMonth, formatHrmYesNo } from '@/views/hrm/utils'

import EmployeeInsuranceInfoForm from './employee-insurance-info-form.vue'

defineOptions({ name: 'HrmEmployeeInsuranceInfo' })

const props = defineProps<{
  employeeId: number
}>()

const loading = ref(true) // 社保资料的加载中
const insuranceInfo = ref<HrmInsuranceEmployeeInfoRespVO>() // 社保资料

/** 获取社保资料 */
async function getInsuranceInfo() {
  loading.value = true
  try {
    insuranceInfo.value = await getInsuranceEmployeeInfo(props.employeeId)
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof EmployeeInsuranceInfoForm>>() // 社保资料表单 Ref

/** 编辑社保资料 */
function handleForm() {
  formRef.value?.open(props.employeeId)
}

/** 初始化 */
onMounted(getInsuranceInfo)
</script>

<template>
  <ContentWrap v-loading="loading" title="社保资料">
    <template #header>
      <ElButton
        v-hasPermi="['hrm:insurance:employee-info:update']"
        class="ml-auto"
        type="primary"
        plain
        @click="handleForm"
      >
        <Icon icon="ep:edit" class="mr-5px" />编辑
      </ElButton>
    </template>
    <ElDescriptions :column="3" border>
      <ElDescriptionsItem label="社保编号">
        {{ insuranceInfo?.socialSecurityNumber }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="公积金编号">
        {{ insuranceInfo?.accumulationFundNumber }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="社保起始月">
        {{ formatHrmMonth(insuranceInfo?.socialSecurityStartMonth) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="参保方案">
        {{ insuranceInfo?.schemeName || insuranceInfo?.schemeId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="本地首次缴纳社保">
        {{ formatHrmYesNo(insuranceInfo?.firstSocialSecurity) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="本地首次缴纳公积金">
        {{ formatHrmYesNo(insuranceInfo?.firstAccumulationFund) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>

  <!-- 表单弹窗：编辑社保资料 -->
  <EmployeeInsuranceInfoForm ref="formRef" @success="getInsuranceInfo" />
</template>
