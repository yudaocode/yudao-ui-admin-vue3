<script lang="ts" setup>
import type { HrmEmployeeSalaryCardRespVO } from '@/api/hrm/employee/salary-card'
import { deleteEmployeeSalaryCard, getEmployeeSalaryCard } from '@/api/hrm/employee/salary-card'

import EmployeeSalaryCardForm from './employee-salary-card-form.vue'

defineOptions({ name: 'HrmEmployeeSalaryCardInfo' })

const props = defineProps<{
  employeeId: number
}>()

const message = useMessage() // 消息弹窗

const loading = ref(true) // 工资卡的加载中
const salaryCard = ref<HrmEmployeeSalaryCardRespVO | null>() // 工资卡

/** 获取工资卡 */
async function getSalaryCard() {
  loading.value = true
  try {
    salaryCard.value = await getEmployeeSalaryCard(props.employeeId)
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof EmployeeSalaryCardForm>>() // 工资卡表单 Ref

/** 编辑工资卡 */
function handleForm() {
  formRef.value?.open(props.employeeId)
}

/** 删除工资卡 */
async function handleDelete() {
  try {
    await message.delConfirm('确定删除当前员工的工资卡信息吗？')
  } catch {
    return
  }
  // 发起删除
  await deleteEmployeeSalaryCard(props.employeeId)
  message.success('工资卡删除成功')
  await getSalaryCard()
}

/** 初始化 */
onMounted(getSalaryCard)
</script>

<template>
  <ContentWrap v-loading="loading" title="工资卡">
    <template #header>
      <ElButton
        v-hasPermi="['hrm:employee:update']"
        class="ml-auto"
        type="primary"
        plain
        @click="handleForm"
      >
        <Icon icon="ep:edit" class="mr-5px" />编辑
      </ElButton>
      <ElButton
        v-if="salaryCard?.id"
        v-hasPermi="['hrm:employee:update']"
        type="danger"
        plain
        @click="handleDelete"
      >
        <Icon icon="ep:delete" class="mr-5px" />删除
      </ElButton>
    </template>
    <ElDescriptions :column="3" border>
      <ElDescriptionsItem label="银行卡号">{{ salaryCard?.bankCardNumber }}</ElDescriptionsItem>
      <ElDescriptionsItem label="开户地区">{{ salaryCard?.bankAreaName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="银行名称">{{ salaryCard?.bankName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="开户支行" :span="3">
        {{ salaryCard?.bankBranchName }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>

  <!-- 表单弹窗：编辑工资卡 -->
  <EmployeeSalaryCardForm ref="formRef" @success="getSalaryCard" />
</template>
