<script lang="ts" setup>
import type { HrmSalaryMonthEmployeeRecordRespVO } from '@/api/hrm/salary/month-record/employee'
import { getSalaryEmployeeMonthRecordPage } from '@/api/hrm/salary/month-record/employee'
import { HrmSalaryMonthStatus } from '@/utils/constants'
import { formatHrmYearMonth, formatHrmMoney } from '@/views/hrm/utils'

defineOptions({ name: 'HrmEmployeeSalaryHistoryList' })

const props = defineProps<{
  employeeId: number
}>()

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<HrmSalaryMonthEmployeeRecordRespVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
}) // 查询参数

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const params = {
      ...queryParams,
      employeeId: props.employeeId,
      monthRecordStatus: HrmSalaryMonthStatus.HISTORY
    }
    const data = await getSalaryEmployeeMonthRecordPage(params)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const detailVisible = ref(false) // 工资明细弹窗是否展示
const detail = ref<HrmSalaryMonthEmployeeRecordRespVO>() // 工资明细

/** 查看工资明细详情 */
function handleDetail(row: HrmSalaryMonthEmployeeRecordRespVO) {
  detail.value = row
  detailVisible.value = true
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap title="历史月度工资">
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn label="计薪月份" width="110">
        <template #default="scope">
          {{ formatHrmYearMonth(scope.row.year, scope.row.month) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="计薪周期" min-width="150">
        <template #default="scope">
          <template v-if="scope.row.actualWorkDay != null && scope.row.needWorkDay != null">
            {{ scope.row.actualWorkDay }} / {{ scope.row.needWorkDay }} 天
          </template>
          <template v-else-if="scope.row.actualWorkDay != null">
            {{ scope.row.actualWorkDay }} 天
          </template>
          <template v-else-if="scope.row.needWorkDay != null">
            应出勤 {{ scope.row.needWorkDay }} 天
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="应发工资" align="right" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.expectedPaySalary) }}</template>
      </ElTableColumn>
      <ElTableColumn label="个人所得税" align="right" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.personalTax) }}</template>
      </ElTableColumn>
      <ElTableColumn label="实发工资" align="right" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.realPaySalary) }}</template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="80">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row)">详情</ElButton>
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

  <!-- 工资明细弹窗 -->
  <Dialog v-model="detailVisible" title="工资明细" width="620px">
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="计薪月份">
        {{ formatHrmYearMonth(detail?.year, detail?.month) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="出勤天数">
        <template v-if="detail?.actualWorkDay != null && detail?.needWorkDay != null">
          {{ detail?.actualWorkDay }} / {{ detail?.needWorkDay }} 天
        </template>
        <template v-else-if="detail?.actualWorkDay != null"
          >{{ detail?.actualWorkDay }} 天</template
        >
        <template v-else-if="detail?.needWorkDay != null">
          应出勤 {{ detail?.needWorkDay }} 天
        </template>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应发工资">
        {{ formatHrmMoney(detail?.expectedPaySalary) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="个人所得税">
        {{ formatHrmMoney(detail?.personalTax) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="实发工资" :span="2">
        {{ formatHrmMoney(detail?.realPaySalary) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElTable v-if="detail?.optionValues?.length" :data="detail.optionValues" class="mt-16px">
      <ElTableColumn label="工资项" prop="name" min-width="180" />
      <ElTableColumn label="金额" align="right" width="140">
        <template #default="scope">{{ formatHrmMoney(scope.row.value) }}</template>
      </ElTableColumn>
    </ElTable>
  </Dialog>
</template>
