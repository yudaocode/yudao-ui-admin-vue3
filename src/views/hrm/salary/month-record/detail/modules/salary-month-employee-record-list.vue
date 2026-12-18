<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { SalaryOptionValueVO } from '@/api/hrm/salary/config/option'
import type { HrmSalaryMonthRecordRespVO } from '@/api/hrm/salary/month-record'
import type { HrmSalaryMonthEmployeeRecordRespVO } from '@/api/hrm/salary/month-record/employee'
import { getSalaryMonthOptionSummary } from '@/api/hrm/salary/month-record'
import { getSalaryMonthEmployeeRecordPage } from '@/api/hrm/salary/month-record/employee'
import { DeptSelect } from '@/views/system/dept/components'
import { formatHrmMoney, getSalaryLeafOptions, getSalaryOptionValue } from '@/views/hrm/utils'

defineOptions({ name: 'HrmSalaryMonthEmployeeRecordList' })

const props = defineProps<{
  record: HrmSalaryMonthRecordRespVO
}>()

const loading = ref(false)
const total = ref(0)
const list = ref<HrmSalaryMonthEmployeeRecordRespVO[]>([])
const summaryList = ref<SalaryOptionValueVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  monthRecordId: props.record.id,
  employeeName: undefined as string | undefined,
  jobNumber: undefined as string | undefined,
  deptId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const optionColumns = computed(() => getSalaryLeafOptions(props.record.optionHeaders))
const summaryMap = computed<Record<number, number>>(() =>
  Object.fromEntries(
    summaryList.value
      .filter((option) => option.code !== undefined)
      .map((option) => [option.code, Number(option.value || 0)])
  )
)

/** 查询员工工资明细 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSalaryMonthEmployeeRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查询工资项汇总 */
async function getSummary() {
  summaryList.value = await getSalaryMonthOptionSummary(queryParams)
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  Promise.all([handleRefresh(), getSummary()])
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 计算工资项合计行 */
function getSummaries({ columns }: { columns: Array<{ property?: string }> }) {
  return columns.map((column, index) => {
    if (index === 0) {
      return '合计'
    }
    const optionCode = Number(column.property?.replace('option-', ''))
    return Number.isSafeInteger(optionCode) ? formatHrmMoney(summaryMap.value[optionCode]) : ''
  })
}

/** 初始化 */
async function init() {
  await Promise.all([handleRefresh(), getSummary()])
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="76px"
    >
      <el-form-item label="员工姓名" prop="employeeName">
        <el-input
          v-model="queryParams.employeeName"
          class="!w-180px"
          clearable
          placeholder="请输入员工姓名"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="工号" prop="jobNumber">
        <el-input
          v-model="queryParams.jobNumber"
          class="!w-160px"
          clearable
          placeholder="请输入工号"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-200px" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon class="mr-5px" icon="ep:search" />搜索</el-button>
        <el-button @click="handleReset"><Icon class="mr-5px" icon="ep:refresh" />重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      v-loading="loading"
      :data="list"
      :show-overflow-tooltip="true"
      :stripe="true"
      :summary-method="getSummaries"
      border
      show-summary
    >
      <el-table-column fixed="left" label="员工姓名" min-width="130" prop="employeeName" />
      <el-table-column fixed="left" label="工号" prop="jobNumber" width="120" />
      <el-table-column label="部门" min-width="130" prop="deptName" />
      <el-table-column label="岗位" min-width="130" prop="postName" />
      <el-table-column
        v-for="option in optionColumns"
        :key="option.code"
        :label="option.name"
        :prop="`option-${option.code}`"
        align="right"
        min-width="120"
      >
        <template #default="scope">
          {{ formatHrmMoney(getSalaryOptionValue(scope.row, option.code)) }}
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
