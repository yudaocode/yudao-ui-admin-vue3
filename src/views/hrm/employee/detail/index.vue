<!-- 员工档案详情页 -->
<script lang="ts" setup>
import type { HrmOperateLogRespVO } from '@/api/hrm/operate-log'
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'

import { ElMessageBox } from 'element-plus'

import { OperateLog } from '@/components/operate-log'
import { parseId, isPositiveId } from '@/utils'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { checkPermi } from '@/utils/permission'
import { getOperateLogPage } from '@/api/hrm/operate-log'
import { cancelEmployeeQuit, deleteEmployee, getEmployee } from '@/api/hrm/employee'
import {
  HrmBizType,
  HrmEmployeeChangeType,
  HrmEmployeeEntryStatus,
  HrmEmployeeStatus
} from '@/utils/constants'

import EmployeeDemoteForm from '../employee-demote-form.vue'
import EmployeeForm from '../employee-form.vue'
import EmployeeFullTimeForm from '../employee-full-time-form.vue'
import EmployeePromoteForm from '../employee-promote-form.vue'
import EmployeeQuitForm from '../employee-quit-form.vue'
import EmployeeRegularForm from '../employee-regular-form.vue'
import EmployeeTransferForm from '../employee-transfer-form.vue'
import EmployeeBasicInfo from './modules/employee-basic-info.vue'
import EmployeeContractList from './modules/employee-contract-list.vue'
import EmployeeDetailsHeader from './employee-details-header.vue'
import EmployeeMaterialFiles from './modules/employee-material-files.vue'
import EmployeePostInfo from './modules/employee-post-info.vue'
import EmployeeSalarySocialSecurity from './modules/employee-salary-social-security.vue'

defineOptions({ name: 'HrmEmployeeDetail' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const { currentRoute, push } = useRouter()
const { delView } = useTagsViewStore()

const employeeId = parseId(route.params.id) as number
const detailLoading = ref(true)
const employee = ref<HrmEmployeeRespVO>()
const logList = ref<HrmOperateLogRespVO[]>([])
const activeTab = ref('post')
const changeableEntryStatuses: number[] = [
  HrmEmployeeEntryStatus.ACTIVE,
  HrmEmployeeEntryStatus.PENDING_LEAVE
] // 允许办理异动的入职状态

const changeActionOptions = computed(() => {
  const actions: Array<{ label: string; changeType: number; icon: string }> = [
    { label: '调整部门/岗位', changeType: HrmEmployeeChangeType.TRANSFER, icon: 'ep:sort' },
    { label: '晋升', changeType: HrmEmployeeChangeType.PROMOTION, icon: 'ep:top' },
    { label: '降级', changeType: HrmEmployeeChangeType.DEMOTION, icon: 'ep:bottom' }
  ]
  if (employee.value?.status === HrmEmployeeStatus.PROBATION) {
    actions.unshift({
      label: '办理转正',
      changeType: HrmEmployeeChangeType.REGULAR,
      icon: 'ep:circle-check'
    })
  }
  if (
    employee.value?.status === HrmEmployeeStatus.INTERN ||
    employee.value?.status === HrmEmployeeStatus.PART_TIME
  ) {
    actions.push({
      label: '转为全职',
      changeType: HrmEmployeeChangeType.FULL_TIME,
      icon: 'ep:user-filled'
    })
  }
  return actions
})

const moreActionOptions = computed(() => {
  const actions: Array<{ label: string; command: string; icon: string }> = []
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.ACTIVE &&
    checkPermi(['hrm:employee:update'])
  ) {
    actions.push({ label: '设置离职', command: 'quit', icon: 'ep:remove' })
  }
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.PENDING_LEAVE &&
    checkPermi(['hrm:employee:update'])
  ) {
    actions.push({ label: '取消离职', command: 'cancelQuit', icon: 'ep:refresh-left' })
  }
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.LEFT &&
    checkPermi(['hrm:employee:update'])
  ) {
    actions.push({ label: '修改离职信息', command: 'quit', icon: 'ep:edit' })
  }
  if (checkPermi(['hrm:employee:delete'])) {
    actions.push({ label: '删除', command: 'delete', icon: 'ep:delete' })
  }
  return actions
})

/** 关闭窗口 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'HrmEmployee' })
}

/** 获取详情 */
async function getEmployeeData() {
  detailLoading.value = true
  try {
    const data = await getEmployee(employeeId)
    if (!data) {
      message.warning('员工档案不存在')
      close()
      return
    }
    employee.value = data
    await getOperateLog()
  } finally {
    detailLoading.value = false
  }
}

/** 获取操作日志 */
async function getOperateLog() {
  const data = await getOperateLogPage({ bizType: HrmBizType.EMPLOYEE, bizId: employeeId })
  logList.value = data.list
}

const employeeFormRef = ref<InstanceType<typeof EmployeeForm>>()

/** 确认员工入职 */
function handleConfirmEntry() {
  employeeFormRef.value?.open('confirm', employeeId)
}

/** 编辑员工档案 */
function openEmployeeForm() {
  employeeFormRef.value?.open('update', employeeId)
}

/** 办理员工再入职 */
function openRehire() {
  employeeFormRef.value?.open('rehire', employeeId)
}

const regularFormRef = ref<InstanceType<typeof EmployeeRegularForm>>()
const transferFormRef = ref<InstanceType<typeof EmployeeTransferForm>>()
const promoteFormRef = ref<InstanceType<typeof EmployeePromoteForm>>()
const demoteFormRef = ref<InstanceType<typeof EmployeeDemoteForm>>()
const fullTimeFormRef = ref<InstanceType<typeof EmployeeFullTimeForm>>()

/** 打开员工异动表单 */
function openChangeAction(command: string | number | object) {
  const currentEmployee = employee.value
  if (!currentEmployee) {
    return
  }
  const changeType = Number(command)
  if (changeType === HrmEmployeeChangeType.REGULAR) {
    regularFormRef.value?.open(currentEmployee)
    return
  }
  if (changeType === HrmEmployeeChangeType.TRANSFER) {
    transferFormRef.value?.open(currentEmployee)
    return
  }
  if (changeType === HrmEmployeeChangeType.PROMOTION) {
    promoteFormRef.value?.open(currentEmployee)
    return
  }
  if (changeType === HrmEmployeeChangeType.DEMOTION) {
    demoteFormRef.value?.open(currentEmployee)
    return
  }
  if (changeType === HrmEmployeeChangeType.FULL_TIME) {
    fullTimeFormRef.value?.open(currentEmployee)
  }
}

const quitFormRef = ref<InstanceType<typeof EmployeeQuitForm>>()

/** 打开员工离职表单 */
function openQuit() {
  if (employee.value) {
    quitFormRef.value?.open(employee.value)
  }
}

/** 取消离职 */
async function handleCancelQuit() {
  let cancelReason: string
  try {
    const { value } = await ElMessageBox.prompt(
      `请输入取消员工“${employee.value?.name}”离职安排的原因`,
      '取消离职',
      {
        inputValidator: (reason: string) => {
          if (!reason.trim()) {
            return '取消原因不能为空'
          }
          return reason.length <= 500 || '取消原因不能超过 500 个字符'
        }
      }
    )
    cancelReason = value
  } catch {
    return
  }
  await cancelEmployeeQuit({ employeeId, reason: cancelReason })
  message.success('已取消离职')
  await handleEmployeeQuitSuccess()
}

/** 删除员工档案 */
async function handleDelete() {
  try {
    await message.delConfirm(`确认删除员工“${employee.value?.name}”的档案吗？`)
  } catch {
    return
  }
  // 发起删除
  await deleteEmployee(employeeId)
  message.success(t('common.delSuccess'))
  close()
}

/** 处理更多操作 */
function handleMoreCommand(command: string) {
  if (command === 'quit') {
    openQuit()
  } else if (command === 'cancelQuit') {
    return handleCancelQuit()
  } else if (command === 'delete') {
    return handleDelete()
  }
}

const postInfoRef = ref<InstanceType<typeof EmployeePostInfo>>()

/** 员工异动成功 */
async function handleEmployeeChangeSuccess() {
  await Promise.all([getEmployeeData(), postInfoRef.value?.refreshChangeRecordList()])
}

/** 员工离职信息变更成功 */
async function handleEmployeeQuitSuccess() {
  await Promise.all([getEmployeeData(), postInfoRef.value?.refreshQuitInfo()])
}

/** 初始化 */
onMounted(async () => {
  if (!isPositiveId(employeeId)) {
    message.warning('参数错误，员工编号不能为空！')
    close()
    return
  }
  await getEmployeeData()
})
</script>

<template>
  <EmployeeDetailsHeader :employee="employee || {}" :loading="detailLoading">
    <ElSpace wrap>
      <ElButton
        v-hasPermi="['hrm:employee:update']"
        :disabled="!employee?.id"
        type="primary"
        @click="openEmployeeForm"
      >
        <Icon icon="ep:edit" class="mr-5px" />编辑
      </ElButton>
      <ElButton
        v-if="employee?.entryStatus === HrmEmployeeEntryStatus.PENDING_ENTRY"
        v-hasPermi="['hrm:employee:update']"
        type="success"
        plain
        @click="handleConfirmEntry"
      >
        <Icon icon="ep:circle-check" class="mr-5px" />确认入职
      </ElButton>
      <ElButton
        v-if="employee?.entryStatus === HrmEmployeeEntryStatus.LEFT"
        v-hasPermi="['hrm:employee:update']"
        type="warning"
        plain
        @click="openRehire"
      >
        <Icon icon="ep:refresh" class="mr-5px" />办理再入职
      </ElButton>
      <ElDropdown
        v-if="changeableEntryStatuses.includes(employee?.entryStatus || 0)"
        v-hasPermi="['hrm:employee:update']"
        trigger="click"
        @command="openChangeAction"
      >
        <ElButton type="primary" plain>
          <Icon icon="ep:sort" class="mr-5px" />办理异动
          <Icon icon="ep:arrow-down" class="ml-5px" />
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem
              v-for="action in changeActionOptions"
              :key="action.changeType"
              :command="action.changeType"
            >
              <Icon :icon="action.icon" class="mr-5px" />{{ action.label }}
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
      <ElDropdown v-if="moreActionOptions.length" trigger="click" @command="handleMoreCommand">
        <ElButton plain> 更多<Icon icon="ep:arrow-down" class="ml-5px" /> </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem
              v-for="(action, index) in moreActionOptions"
              :key="action.command"
              :command="action.command"
              :divided="index > 0 && action.command === 'delete'"
            >
              <Icon :icon="action.icon" class="mr-5px" />{{ action.label }}
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </ElSpace>
  </EmployeeDetailsHeader>

  <ElCol v-loading="detailLoading">
    <ElTabs v-model="activeTab">
      <ElTabPane label="岗位信息" name="post">
        <EmployeePostInfo
          v-if="employee"
          ref="postInfoRef"
          :employee="employee"
          :employee-id="employeeId"
          @edit-quit="openQuit"
          @refresh="getEmployeeData"
        />
      </ElTabPane>
      <ElTabPane label="基本信息" name="basic" lazy>
        <EmployeeBasicInfo v-if="employee" :employee="employee" :employee-id="employeeId" />
      </ElTabPane>
      <ElTabPane label="员工合同" name="contract" lazy>
        <ContentWrap title="合同信息">
          <EmployeeContractList :employee-id="employeeId" />
        </ContentWrap>
      </ElTabPane>
      <ElTabPane label="工资社保" name="salary" lazy>
        <EmployeeSalarySocialSecurity :employee-id="employeeId" />
      </ElTabPane>
      <ElTabPane label="材料附件" name="file" lazy>
        <EmployeeMaterialFiles :employee-id="employeeId" @success="getOperateLog" />
      </ElTabPane>
      <ElTabPane label="操作记录" name="operateLog">
        <OperateLog :loading="detailLoading" :log-list="logList" />
      </ElTabPane>
    </ElTabs>
  </ElCol>

  <!-- 表单弹窗：添加/修改 -->
  <EmployeeForm ref="employeeFormRef" @success="getEmployeeData" />
  <!-- 表单弹窗：员工转正 -->
  <EmployeeRegularForm ref="regularFormRef" @success="handleEmployeeChangeSuccess" />
  <!-- 表单弹窗：员工调岗 -->
  <EmployeeTransferForm ref="transferFormRef" @success="handleEmployeeChangeSuccess" />
  <!-- 表单弹窗：员工晋升 -->
  <EmployeePromoteForm ref="promoteFormRef" @success="handleEmployeeChangeSuccess" />
  <!-- 表单弹窗：员工降级 -->
  <EmployeeDemoteForm ref="demoteFormRef" @success="handleEmployeeChangeSuccess" />
  <!-- 表单弹窗：员工转为全职 -->
  <EmployeeFullTimeForm ref="fullTimeFormRef" @success="handleEmployeeChangeSuccess" />
  <!-- 表单弹窗：员工离职 -->
  <EmployeeQuitForm ref="quitFormRef" @success="handleEmployeeQuitSuccess" />
</template>
