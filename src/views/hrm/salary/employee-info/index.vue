<!-- 薪资档案列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { HrmSalaryEmployeeInfoRespVO } from '@/api/hrm/salary/employee-info'
import { DICT_TYPE, HrmEmployeeStatus, HrmEmployeeStatusTab } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { dateColumnFormatter } from '@/utils/date'
import {
  getSalaryEmployeeInfoPage,
  getSalaryEmployeeInfoStatusCount
} from '@/api/hrm/salary/employee-info'
import { DeptSelect } from '@/views/system/dept/components'
import { formatHrmMoney } from '@/views/hrm/utils'

import SalaryEmployeeInfoBatchForm from './modules/salary-employee-info-batch-form.vue'
import SalaryEmployeeInfoForm from './salary-employee-info-form.vue'
import SalaryEmployeeInfoImportForm from './modules/salary-employee-info-import-form.vue'

defineOptions({ name: 'HrmSalaryEmployeeInfo' })

const router = useRouter()
const loading = ref(false)
const total = ref(0)
const list = ref<HrmSalaryEmployeeInfoRespVO[]>([])
const activeStatus = ref(String(HrmEmployeeStatusTab.ACTIVE))
const statusCountMap = ref<Record<number, number>>({})
const selectedEmployeeIds = ref<number[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  search: undefined,
  deptId: undefined,
  postName: undefined,
  statusCategory: HrmEmployeeStatusTab.ACTIVE as number,
  changeType: undefined
})
const queryFormRef = ref<FormInstance>()
const employeeInfoFormRef = ref<InstanceType<typeof SalaryEmployeeInfoForm>>()
const employeeInfoBatchFormRef = ref<InstanceType<typeof SalaryEmployeeInfoBatchForm>>()
const importFormRef = ref<InstanceType<typeof SalaryEmployeeInfoImportForm>>()
const statusItems = [
  { status: HrmEmployeeStatusTab.ACTIVE, label: '在职' },
  { status: HrmEmployeeStatusTab.FULL_TIME, label: '全职' },
  {
    status: HrmEmployeeStatus.INTERN,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.INTERN)
  },
  {
    status: HrmEmployeeStatus.LABOR,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.LABOR)
  },
  {
    status: HrmEmployeeStatus.CONSULTANT,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.CONSULTANT)
  },
  {
    status: HrmEmployeeStatus.REHIRE,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.REHIRE)
  },
  {
    status: HrmEmployeeStatus.OUTSOURCE,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.OUTSOURCE)
  },
  {
    status: HrmEmployeeStatus.PART_TIME,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.PART_TIME)
  },
  {
    status: HrmEmployeeStatus.PROBATION,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.PROBATION)
  },
  {
    status: HrmEmployeeStatus.REGULAR,
    label: getDictLabel(DICT_TYPE.HRM_EMPLOYEE_STATUS, HrmEmployeeStatus.REGULAR)
  }
]

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const [data, statusCounts] = await Promise.all([
      getSalaryEmployeeInfoPage(queryParams),
      getSalaryEmployeeInfoStatusCount(queryParams)
    ])
    list.value = data.list
    total.value = data.total
    statusCountMap.value = statusCounts.reduce<Record<number, number>>((countMap, item) => {
      countMap[item.status] = item.count
      return countMap
    }, {})
    selectedEmployeeIds.value = []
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
  activeStatus.value = String(HrmEmployeeStatusTab.ACTIVE)
  queryParams.statusCategory = HrmEmployeeStatusTab.ACTIVE
  handleQuery()
}

/** 切换员工状态 */
function handleStatusTabChange() {
  queryParams.statusCategory = Number(activeStatus.value)
  handleQuery()
}

/** 查看薪资档案详情 */
function handleDetail(employeeId?: number) {
  if (!employeeId) {
    return
  }
  router.push({ name: 'HrmSalaryEmployeeInfoDetail', params: { id: employeeId } })
}

/** 处理表格选择 */
function handleSelectionChange(rows: HrmSalaryEmployeeInfoRespVO[]) {
  selectedEmployeeIds.value = rows
    .map((row) => row.employeeId)
    .filter((employeeId): employeeId is number => employeeId !== undefined)
}

/** 获得员工当前工资合计 */
function getSalaryTotal(salaryEmployee: HrmSalaryEmployeeInfoRespVO) {
  return salaryEmployee.status === HrmEmployeeStatus.PROBATION
    ? salaryEmployee.probationSalary
    : salaryEmployee.regularSalary
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【薪资】计薪设置、薪资档案、月度工资、工资条"
    url="https://doc.iocoder.cn/hrm/salary/config/"
  />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="员工" prop="search">
        <ElInput
          v-model="queryParams.search"
          class="!w-220px"
          clearable
          placeholder="请输入姓名或工号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-220px" />
      </ElFormItem>
      <ElFormItem label="岗位" prop="postName">
        <ElInput
          v-model="queryParams.postName"
          class="!w-180px"
          clearable
          placeholder="请输入岗位名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="changeType">
        <ElSelect
          v-model="queryParams.changeType"
          class="!w-170px"
          clearable
          placeholder="请选择档案状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_SALARY_CHANGE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon class="mr-5px" icon="ep:search" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon class="mr-5px" icon="ep:refresh" />重置</ElButton>
        <ElButton
          v-hasPermi="['hrm:salary:employee-info:update']"
          plain
          type="primary"
          @click="employeeInfoBatchFormRef?.open(selectedEmployeeIds)"
        >
          <Icon class="mr-5px" icon="ep:operation" />批量调薪
        </ElButton>
        <ElButton
          v-hasPermi="['hrm:salary:employee-info:import']"
          plain
          type="warning"
          @click="importFormRef?.open('fix')"
        >
          <Icon class="mr-5px" icon="ep:upload" />导入定薪
        </ElButton>
        <ElButton
          v-hasPermi="['hrm:salary:employee-info:import']"
          plain
          type="warning"
          @click="importFormRef?.open('change')"
        >
          <Icon class="mr-5px" icon="ep:upload" />导入调薪
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 薪资档案列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-change="handleStatusTabChange">
      <ElTabPane v-for="item in statusItems" :key="item.status" :name="String(item.status)">
        <template #label>{{ item.label }}（{{ statusCountMap[item.status] || 0 }}）</template>
      </ElTabPane>
    </ElTabs>
    <ElTable
      v-loading="loading"
      :data="list"
      :show-overflow-tooltip="true"
      :stripe="true"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn type="selection" width="46" />
      <ElTableColumn fixed="left" label="员工姓名" min-width="140">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.employeeId)">
            {{ scope.row.employeeName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="工号" prop="jobNumber" width="120" />
      <ElTableColumn label="部门" min-width="140" prop="deptName" />
      <ElTableColumn label="岗位" prop="postName" min-width="140" />
      <ElTableColumn align="center" label="员工状态" width="100">
        <template #default="scope">
          <dict-tag
            v-if="scope.row.status != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
            :value="scope.row.status"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="入职日期"
        prop="entryTime"
        width="120"
      />
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="转正日期"
        prop="regularTime"
        width="120"
      />
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="最近调整日期"
        prop="effectTime"
        width="120"
      />
      <ElTableColumn align="center" label="调薪原因" prop="changeReason" width="120">
        <template #default="scope">
          <dict-tag
            v-if="scope.row.changeReason != null"
            :type="DICT_TYPE.HRM_SALARY_CHANGE_REASON"
            :value="scope.row.changeReason"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="工资合计" width="130">
        <template #default="scope">{{ formatHrmMoney(getSalaryTotal(scope.row)) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="140">
        <template #default="scope">
          <ElButton
            v-hasPermi="['hrm:salary:employee-info:update']"
            link
            type="primary"
            @click="employeeInfoFormRef?.open(scope.row.employeeId)"
          >
            {{ scope.row.id ? '调薪' : '定薪' }}
          </ElButton>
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

  <!-- 定薪、批量调薪和导入弹窗 -->
  <SalaryEmployeeInfoForm ref="employeeInfoFormRef" @success="handleRefresh" />
  <SalaryEmployeeInfoBatchForm ref="employeeInfoBatchFormRef" @success="handleRefresh" />
  <SalaryEmployeeInfoImportForm ref="importFormRef" @success="handleRefresh" />
</template>
