<!-- 历史工资表列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { HrmSalaryMonthRecordRespVO } from '@/api/hrm/salary/month-record'
import { getSalaryMonthRecordPage } from '@/api/hrm/salary/month-record'
import { HrmSalaryMonthStatus } from '@/utils/constants'
import { formatHrmYearMonth, formatHrmMoney } from '@/views/hrm/utils'

defineOptions({ name: 'HrmSalaryHistory' })

const router = useRouter() // 路由
const loading = ref(false) // 列表加载中
const total = ref(0) // 列表总数
const list = ref<HrmSalaryMonthRecordRespVO[]>([]) // 历史工资表列表
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  year: String(new Date().getFullYear())
}) // 查询参数
const queryFormRef = ref<FormInstance>() // 查询表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const params = {
      ...queryParams,
      year: queryParams.year ? Number(queryParams.year) : undefined,
      status: HrmSalaryMonthStatus.HISTORY
    }
    const data = await getSalaryMonthRecordPage(params)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看历史工资表详情 */
function handleDetail(id?: number) {
  if (!id) {
    return
  }
  router.push({ name: 'HrmSalaryHistoryDetail', params: { id } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【薪资】月度工资、工资条" url="https://doc.iocoder.cn/hrm/salary/payroll/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="年份" prop="year">
        <ElDatePicker
          v-model="queryParams.year"
          class="!w-160px"
          clearable
          placeholder="请选择年份"
          type="year"
          value-format="YYYY"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon class="mr-5px" icon="ep:search" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon class="mr-5px" icon="ep:refresh" />重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 历史工资表列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn fixed="left" label="工资表" min-width="180" prop="title">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="月份" width="100">
        <template #default="scope">
          {{ formatHrmYearMonth(scope.row.year, scope.row.month) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="计薪人数" prop="employeeCount" width="100" />
      <ElTableColumn align="right" label="应发工资" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.expectedPaySalary) }}</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="实发工资" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.realPaySalary) }}</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="个税总额" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.personalTax) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="90">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row.id)">详情</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
