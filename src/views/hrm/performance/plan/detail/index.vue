<!-- KPI 考核详情页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'
import type { HrmOperateLogRespVO } from '@/api/hrm/operate-log'
import type { HrmPerformancePlanRespVO } from '@/api/hrm/performance/plan'
import type {
  HrmPerformanceAssessmentRespVO,
  PerformanceStageCountVO
} from '@/api/hrm/performance/assessment'
import { OperateLog } from '@/components/operate-log'
import { parseId } from '@/utils'

import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE, HrmBizType, HrmPerformancePlanStatus } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { getOperateLogPage } from '@/api/hrm/operate-log'
import {
  archivePerformancePlan,
  deletePerformancePlan,
  getPerformancePlan,
  getPerformancePlanLevelCount,
  getPerformancePlanStageCount,
  openPerformancePlanScoring,
  startPerformancePlan,
  startPerformancePlanInterview,
  terminatePerformancePlan
} from '@/api/hrm/performance/plan'
import {
  getPerformanceAssessmentPage,
  removePerformancePlanEmployees
} from '@/api/hrm/performance/assessment'
import { DeptSelect } from '@/views/system/dept/components'

import PerformancePlanAssessmentAddForm from '../performance-plan-assessment-add-form.vue'
import PerformancePlanDetailsHeader from './modules/performance-plan-details-header.vue'
import PerformancePlanDetailsInfo from './modules/performance-plan-details-info.vue'

defineOptions({ name: 'HrmPerformancePlanDetail' })

const RESULT_LEVEL_EMPTY_VALUE = '__RESULT_LEVEL_EMPTY__' // 未定级绩效结果的筛选哨兵值
const route = useRoute()
const message = useMessage()
const { t } = useI18n()
const { currentRoute, push } = useRouter()
const { delView } = useTagsViewStore()
const id = parseId(route.params.id) as number
const loading = ref(false)
const employeeLoading = ref(false)
const plan = ref<HrmPerformancePlanRespVO>({ name: '' })
const employeeList = ref<HrmPerformanceAssessmentRespVO[]>([])
const employeeTotal = ref(0)
const levelList = ref<string[]>([])
const stageCountList = ref<PerformanceStageCountVO[]>([])
const selectedEmployeeIds = ref<number[]>([])
const logList = ref<HrmOperateLogRespVO[]>([])
const logLoading = ref(true)
const activeTab = ref(route.query.tab === 'employees' ? 'employees' : 'details')
const assessmentAddFormRef = ref<InstanceType<typeof PerformancePlanAssessmentAddForm>>()
const employeeQueryFormRef = ref<FormInstance>()
const employeeTableRef = ref<TableInstance>()
const employeeQuery = reactive({
  pageNo: 1,
  pageSize: 10,
  planId: id,
  search: undefined,
  deptId: undefined,
  employeeType: undefined,
  employeeStatus: undefined,
  stageType: undefined,
  resultLevel: undefined as string | undefined,
  resultLevelEmpty: undefined as boolean | undefined
})
const resultLevelFilter = computed({
  get: () =>
    employeeQuery.resultLevelEmpty ? RESULT_LEVEL_EMPTY_VALUE : employeeQuery.resultLevel,
  set: (value?: string) => {
    employeeQuery.resultLevel = value && value !== RESULT_LEVEL_EMPTY_VALUE ? value : undefined
    employeeQuery.resultLevelEmpty = value === RESULT_LEVEL_EMPTY_VALUE ? true : undefined
  }
})
const isEditable = computed(
  () =>
    plan.value.status === HrmPerformancePlanStatus.DRAFT ||
    plan.value.status === HrmPerformancePlanStatus.NOT_STARTED
)
const showMoreActions = computed(
  () => isEditable.value || plan.value.status === HrmPerformancePlanStatus.RUNNING
)

/** 关闭详情 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'HrmPerformancePlan' })
}

/** 打开 KPI 考核表单 */
function openForm() {
  push({
    name: 'HrmPerformancePlanForm',
    query: { type: 'update', id }
  })
}

/** 查看 KPI 考核设置 */
function openSettings() {
  push({
    name: 'HrmPerformancePlanForm',
    query: { type: 'view', id }
  })
}

/** 打开员工考核详情 */
function openAssessmentDetail(assessmentId?: number) {
  if (!assessmentId) {
    return
  }
  push({
    name: 'HrmPerformanceAssessmentDetail',
    params: { id: assessmentId },
    query: { planId: id }
  })
}

/** 获得计划详情 */
async function getPlan() {
  loading.value = true
  try {
    const data = await getPerformancePlan(id)
    if (!data) {
      message.warning('记录不存在或已删除')
      close()
      return
    }
    plan.value = data
  } finally {
    loading.value = false
  }
}

/** 获得参评员工 */
async function getEmployeeList() {
  employeeLoading.value = true
  try {
    const data = await getPerformanceAssessmentPage(employeeQuery)
    employeeList.value = data.list
    employeeTotal.value = data.total
    selectedEmployeeIds.value = []
    employeeTableRef.value?.clearSelection()
  } finally {
    employeeLoading.value = false
  }
}

/** 获得参评员工统计 */
async function getEmployeeStatistics() {
  const [stageCounts, levelCounts] = await Promise.all([
    getPerformancePlanStageCount(id),
    getPerformancePlanLevelCount(id)
  ])
  stageCountList.value = stageCounts
  levelList.value = levelCounts
    .map((item) => item.levelName)
    .filter((levelName): levelName is string => !!levelName)
}

/** 获得操作日志 */
async function getOperateLog() {
  logLoading.value = true
  try {
    const data = await getOperateLogPage({
      bizType: HrmBizType.PERFORMANCE_PLAN,
      bizId: id
    })
    logList.value = data.list
  } finally {
    logLoading.value = false
  }
}

/** 刷新详情 */
async function getData() {
  await Promise.all([getPlan(), getEmployeeList(), getEmployeeStatistics(), getOperateLog()])
}

/** 搜索参评员工 */
function handleEmployeeQuery() {
  employeeQuery.pageNo = 1
  getEmployeeList()
}

/** 重置参评员工搜索 */
function resetEmployeeQuery() {
  employeeQueryFormRef.value?.resetFields()
  resultLevelFilter.value = undefined
  handleEmployeeQuery()
}

/** 处理参评员工选择 */
function handleEmployeeSelectionChange(rows: HrmPerformanceAssessmentRespVO[]) {
  selectedEmployeeIds.value = rows
    .map((row) => row.employeeId)
    .filter((employeeId): employeeId is number => !!employeeId)
}

/** 移除参评员工 */
async function handleRemoveEmployees() {
  try {
    await message.confirm(`确认移除选中的 ${selectedEmployeeIds.value.length} 名参评员工？`)
    await removePerformancePlanEmployees({
      planId: id,
      employeeIds: selectedEmployeeIds.value
    })
    message.success('参评员工移除成功')
    await getData()
  } catch {}
}

/** 执行计划生命周期操作 */
async function handleAction(action: 'start' | 'open' | 'interview' | 'archive' | 'terminate') {
  const actionName = {
    start: '启动计划',
    open: '开启评分',
    interview: '发起绩效面谈',
    archive: '归档计划',
    terminate: '终止计划'
  }[action]
  try {
    await message.confirm(`确认${actionName}？`)
    if (action === 'start') {
      await startPerformancePlan(id)
    } else if (action === 'open') {
      await openPerformancePlanScoring(id)
    } else if (action === 'interview') {
      await startPerformancePlanInterview(id)
    } else if (action === 'archive') {
      await archivePerformancePlan(id)
    } else {
      await terminatePerformancePlan(id)
    }
    message.success(t('common.updateSuccess'))
    if (action === 'terminate') {
      close()
      return
    }
    await getData()
  } catch {}
}

/** 删除绩效计划 */
async function handleDelete() {
  try {
    await message.delConfirm()
    // 发起删除
    await deletePerformancePlan(id)
    message.success(t('common.delSuccess'))
    close()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  if (!id) {
    return
  }
  getData()
})
</script>

<template>
  <PerformancePlanDetailsHeader :loading="loading" :plan="plan" @back="close">
    <ElSpace wrap>
      <ElButton
        v-if="isEditable"
        v-hasPermi="['hrm:performance:plan:update']"
        type="primary"
        @click="openForm"
      >
        <Icon class="mr-5px" icon="ep:edit" />编辑
      </ElButton>
      <ElButton v-else type="primary" plain @click="openSettings">
        <Icon class="mr-5px" icon="ep:view" />查看考核设置
      </ElButton>
      <ElButton
        v-if="isEditable"
        v-hasPermi="['hrm:performance:plan:update']"
        type="success"
        @click="handleAction('start')"
      >
        启动
      </ElButton>
      <ElButton
        v-if="plan.status === HrmPerformancePlanStatus.RUNNING && plan.scoringReady"
        v-hasPermi="['hrm:performance:plan:update']"
        type="warning"
        @click="handleAction('open')"
      >
        开启评分
      </ElButton>
      <ElDropdown v-if="showMoreActions" trigger="click">
        <ElButton>更多<Icon class="ml-5px" icon="ep:arrow-down" /></ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem
              v-if="plan.status === HrmPerformancePlanStatus.RUNNING && plan.interviewReady"
              @click="handleAction('interview')"
            >
              发起面谈
            </ElDropdownItem>
            <ElDropdownItem
              v-if="plan.status === HrmPerformancePlanStatus.RUNNING && plan.archiveReady"
              @click="handleAction('archive')"
            >
              归档
            </ElDropdownItem>
            <ElDropdownItem
              v-if="plan.status === HrmPerformancePlanStatus.RUNNING"
              @click="handleAction('terminate')"
            >
              终止
            </ElDropdownItem>
            <ElDropdownItem v-if="isEditable" @click="handleDelete">删除</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </ElSpace>
  </PerformancePlanDetailsHeader>

  <ElCol>
    <ElTabs v-model="activeTab">
      <ElTabPane label="详细资料" name="details">
        <PerformancePlanDetailsInfo :plan="plan" />
      </ElTabPane>
      <ElTabPane :label="`参评员工（${employeeTotal}）`" name="employees">
        <ContentWrap>
          <ElForm
            ref="employeeQueryFormRef"
            :inline="true"
            :model="employeeQuery"
            class="-mb-15px"
            label-width="76px"
          >
            <ElFormItem label="员工信息" prop="search">
              <ElInput
                v-model="employeeQuery.search"
                clearable
                class="!w-220px"
                placeholder="请输入姓名、工号或手机号"
                @keyup.enter="handleEmployeeQuery"
              />
            </ElFormItem>
            <ElFormItem label="部门" prop="deptId">
              <DeptSelect v-model="employeeQuery.deptId" class="!w-180px" />
            </ElFormItem>
            <ElFormItem label="聘用形式" prop="employeeType">
              <ElSelect
                v-model="employeeQuery.employeeType"
                clearable
                class="!w-150px"
                placeholder="请选择"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.HRM_EMPLOYEE_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="员工状态" prop="employeeStatus">
              <ElSelect
                v-model="employeeQuery.employeeStatus"
                clearable
                class="!w-150px"
                placeholder="请选择"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.HRM_EMPLOYEE_STATUS)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="当前阶段" prop="stageType">
              <ElSelect
                v-model="employeeQuery.stageType"
                clearable
                class="!w-150px"
                placeholder="请选择"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="结果等级">
              <ElSelect v-model="resultLevelFilter" clearable class="!w-140px" placeholder="请选择">
                <ElOption v-for="level in levelList" :key="level" :label="level" :value="level" />
                <ElOption label="未定级" :value="RESULT_LEVEL_EMPTY_VALUE" />
              </ElSelect>
            </ElFormItem>
            <ElFormItem>
              <ElButton @click="handleEmployeeQuery">
                <Icon icon="ep:search" class="mr-5px" />搜索
              </ElButton>
              <ElButton @click="resetEmployeeQuery">
                <Icon icon="ep:refresh" class="mr-5px" />重置
              </ElButton>
              <ElButton
                v-if="isEditable"
                v-hasPermi="['hrm:performance:plan:update']"
                plain
                type="primary"
                @click="assessmentAddFormRef?.open(id)"
              >
                <Icon icon="ep:plus" class="mr-5px" />添加员工
              </ElButton>
              <ElButton
                v-if="isEditable"
                v-hasPermi="['hrm:performance:plan:update']"
                :disabled="!selectedEmployeeIds.length"
                plain
                type="danger"
                @click="handleRemoveEmployees"
              >
                <Icon icon="ep:delete" class="mr-5px" />移除员工
              </ElButton>
            </ElFormItem>
          </ElForm>
        </ContentWrap>
        <ContentWrap>
          <div v-if="stageCountList.length" class="mb-12px flex flex-wrap gap-8px">
            <ElTag v-for="item in stageCountList" :key="item.stageType" effect="plain">
              {{
                getDictLabel(DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS, item.stageType) || '未知阶段'
              }}（{{ item.count }}）
            </ElTag>
          </div>
          <ElTable
            ref="employeeTableRef"
            v-loading="employeeLoading"
            :data="employeeList"
            row-key="id"
            @selection-change="handleEmployeeSelectionChange"
          >
            <ElTableColumn v-if="isEditable" type="selection" width="50" />
            <ElTableColumn label="员工姓名" prop="employeeName" min-width="130">
              <template #default="scope">
                <ElButton link type="primary" @click="openAssessmentDetail(scope.row.id)">
                  {{ scope.row.employeeName }}
                </ElButton>
              </template>
            </ElTableColumn>
            <ElTableColumn label="工号" prop="jobNumber" min-width="120" />
            <ElTableColumn label="手机号" prop="mobile" min-width="130" />
            <ElTableColumn label="部门" prop="deptName" min-width="130" show-overflow-tooltip />
            <ElTableColumn align="center" label="聘用形式" width="100">
              <template #default="scope">
                <dict-tag :type="DICT_TYPE.HRM_EMPLOYEE_TYPE" :value="scope.row.employeeType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="员工状态" width="100">
              <template #default="scope">
                <dict-tag :type="DICT_TYPE.HRM_EMPLOYEE_STATUS" :value="scope.row.employeeStatus" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="阶段" width="120">
              <template #default="scope">
                <dict-tag
                  :type="DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS"
                  :value="scope.row.stageType"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn
              label="当前处理人"
              prop="currentHandlerName"
              min-width="120"
              show-overflow-tooltip
            />
            <ElTableColumn align="center" label="分数" prop="score" width="90" />
            <ElTableColumn align="center" label="等级" prop="resultLevel" width="90" />
            <ElTableColumn align="center" label="系数" prop="coefficient" width="90" />
          </ElTable>
          <Pagination
            v-model:page="employeeQuery.pageNo"
            v-model:limit="employeeQuery.pageSize"
            :total="employeeTotal"
            @pagination="getEmployeeList"
          />
        </ContentWrap>
      </ElTabPane>
      <ElTabPane label="操作日志" name="operateLog">
        <OperateLog :loading="logLoading" :log-list="logList" />
      </ElTabPane>
    </ElTabs>
  </ElCol>

  <PerformancePlanAssessmentAddForm ref="assessmentAddFormRef" @success="getData" />
</template>
