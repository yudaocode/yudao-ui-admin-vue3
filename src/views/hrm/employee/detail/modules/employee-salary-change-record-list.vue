<script lang="ts" setup>
import type { HrmSalaryChangeRecordRespVO } from '@/api/hrm/salary/change-record'
import { DICT_TYPE, HrmSalaryRecordType } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import { getSalaryChangeRecordList } from '@/api/hrm/salary/change-record'
import { formatHrmMoney } from '@/views/hrm/utils'

defineOptions({ name: 'HrmEmployeeSalaryChangeRecordList' })

const props = defineProps<{
  employeeId: number
}>()

const loading = ref(true) // 列表的加载中
const list = ref<HrmSalaryChangeRecordRespVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getSalaryChangeRecordList(props.employeeId)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap title="定薪/调薪记录">
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn
        label="生效日期"
        prop="effectTime"
        width="120"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn label="类型" prop="recordType" width="90">
        <template #default="scope">
          {{ scope.row.recordType === HrmSalaryRecordType.FIXED ? '定薪' : '调薪' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="原因" prop="changeReason" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_SALARY_CHANGE_REASON" :value="scope.row.changeReason" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="调整前" align="right" prop="beforeTotal" width="120">
        <template #default="scope">{{ formatHrmMoney(scope.row.beforeTotal) }}</template>
      </ElTableColumn>
      <ElTableColumn label="调整后" align="right" prop="afterTotal" width="120">
        <template #default="scope">{{ formatHrmMoney(scope.row.afterTotal) }}</template>
      </ElTableColumn>
      <ElTableColumn label="试用调整前" align="right" prop="probationBeforeTotal" width="120">
        <template #default="scope">{{ formatHrmMoney(scope.row.probationBeforeTotal) }}</template>
      </ElTableColumn>
      <ElTableColumn label="试用调整后" align="right" prop="probationAfterTotal" width="120">
        <template #default="scope">{{ formatHrmMoney(scope.row.probationAfterTotal) }}</template>
      </ElTableColumn>
      <ElTableColumn label="状态" prop="status" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_SALARY_CHANGE_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" prop="remark" min-width="160" />
    </ElTable>
  </ContentWrap>
</template>
