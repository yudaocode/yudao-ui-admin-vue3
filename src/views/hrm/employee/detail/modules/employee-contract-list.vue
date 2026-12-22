<script lang="ts" setup>
import type { HrmEmployeeContractRespVO } from '@/api/hrm/employee/contract'
import { DICT_TYPE } from '@/utils/constants'
import { getFileNameFromUrl } from '@/utils/file'
import { dateColumnFormatter } from '@/utils/date'
import { openSafeUrl } from '@/utils/url'
import { deleteEmployeeContract, getEmployeeContractList } from '@/api/hrm/employee/contract'
import {
  formatEmployeeContractStatus,
  formatEmployeeContractType,
  formatHrmDate
} from '@/views/hrm/utils'

import EmployeeContractForm from './employee-contract-form.vue'

defineOptions({ name: 'HrmEmployeeContractList' })

const props = defineProps<{
  employeeId: number
}>()

const message = useMessage() // 消息弹窗
const { t } = useI18n()
const loading = ref(true) // 列表的加载中
const list = ref<HrmEmployeeContractRespVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getEmployeeContractList(props.employeeId)
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof EmployeeContractForm>>() // 表单 Ref

/** 新增或编辑员工合同 */
function handleForm(row?: HrmEmployeeContractRespVO) {
  formRef.value?.open(props.employeeId, row)
}

/** 删除按钮操作 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteEmployeeContract(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 操作栏 -->
  <ElRow class="mb-12px" justify="end">
    <ElButton v-hasPermi="['hrm:employee:update']" type="primary" plain @click="handleForm()">
      <Icon icon="ep:plus" class="mr-5px" />新增
    </ElButton>
  </ElRow>
  <!-- 列表 -->
  <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
    <ElTableColumn label="合同编号" prop="no" min-width="150" />
    <ElTableColumn label="合同类型" prop="type" width="110">
      <template #default="{ row }">{{ formatEmployeeContractType(row.type) }}</template>
    </ElTableColumn>
    <ElTableColumn label="开始日期" prop="startTime" width="120" :formatter="dateColumnFormatter" />
    <ElTableColumn label="结束日期" prop="endTime" width="120" :formatter="dateColumnFormatter" />
    <ElTableColumn label="期限" prop="term" width="90">
      <template #default="{ row }">{{ row.term != null ? `${row.term} 年` : '' }}</template>
    </ElTableColumn>
    <ElTableColumn label="合同状态" prop="status" width="110">
      <template #default="{ row }">{{ formatEmployeeContractStatus(row.status) }}</template>
    </ElTableColumn>
    <ElTableColumn label="签约公司" prop="signCompany" min-width="150" />
    <ElTableColumn label="签订日期" prop="signTime" width="120">
      <template #default="{ row }">{{ formatHrmDate(row.signTime) }}</template>
    </ElTableColumn>
    <ElTableColumn label="到期提醒" prop="expireRemind" width="100">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.expireRemind" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="备注" prop="remark" min-width="160" />
    <ElTableColumn label="附件" min-width="180">
      <template #default="{ row }">
        <div v-if="row.fileUrls?.length" class="flex flex-col items-start">
          <ElLink
            v-for="url in row.fileUrls"
            :key="url"
            type="primary"
            underline="never"
            @click="openSafeUrl(url)"
          >
            {{ getFileNameFromUrl(url) }}
          </ElLink>
        </div>
      </template>
    </ElTableColumn>
    <ElTableColumn label="操作" fixed="right" width="120">
      <template #default="{ row }">
        <ElButton v-hasPermi="['hrm:employee:update']" link type="primary" @click="handleForm(row)">
          编辑
        </ElButton>
        <ElButton
          v-hasPermi="['hrm:employee:delete']"
          link
          type="danger"
          @click="handleDelete(row.id)"
        >
          删除
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>

  <!-- 表单弹窗：添加/修改 -->
  <EmployeeContractForm ref="formRef" @success="handleRefresh" />
</template>
