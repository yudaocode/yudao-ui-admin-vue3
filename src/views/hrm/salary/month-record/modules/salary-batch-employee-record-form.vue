<script lang="ts" setup>
import type { HrmSalaryMonthRecordRespVO } from '@/api/hrm/salary/month-record'
import type { HrmSalaryMonthEmployeeRecordRespVO } from '@/api/hrm/salary/month-record/employee'
import type { HrmSalaryOptionRespVO } from '@/api/hrm/salary/config/option'
import {
  getSalaryMonthEmployeeRecordList,
  updateSalaryMonthEmployeeRecordList
} from '@/api/hrm/salary/month-record/employee'
import { HRM_SALARY_COMPUTED_OPTION_CODES } from '@/utils/constants'
import {
  getSalaryLeafOptions,
  getSalaryOptionNumberValue,
  updateSalaryOptionValue
} from '@/views/hrm/utils'

defineOptions({ name: 'HrmSalaryBatchEmployeeRecordForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件

const dialogVisible = ref(false) // 弹窗是否显示
const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const loading = ref(false) // 数据加载中
const edited = ref(false) // 是否存在未保存修改
const editedEmployeeIdSet = ref<Set<number>>(new Set()) // 已修改员工编号
const list = ref<HrmSalaryMonthEmployeeRecordRespVO[]>([]) // 员工工资列表
const editableOptions = ref<HrmSalaryOptionRespVO[]>([]) // 可编辑薪资项

/** 打开弹窗 */
async function open(
  record: HrmSalaryMonthRecordRespVO,
  queryParams: {
    employeeChangeType?: number
    employeeName?: string
    jobNumber?: string
    deptId?: number
  }
) {
  if (!record.id) {
    return
  }
  dialogVisible.value = true
  loading.value = true
  try {
    // 批量编辑按当前筛选条件取全量数据，不复用主表的分页参数
    const employeeRecords = await getSalaryMonthEmployeeRecordList({
      employeeChangeType: queryParams.employeeChangeType,
      employeeName: queryParams.employeeName,
      jobNumber: queryParams.jobNumber,
      deptId: queryParams.deptId,
      monthRecordId: record.id
    })
    list.value = employeeRecords
    editableOptions.value = getSalaryLeafOptions(record.optionHeaders).filter(
      (option) => !HRM_SALARY_COMPUTED_OPTION_CODES.has(option.code)
    )
    edited.value = false
    editedEmployeeIdSet.value = new Set()
  } finally {
    loading.value = false
  }
}

/** 更新员工指定薪资项金额 */
function handleOptionUpdate(
  record: HrmSalaryMonthEmployeeRecordRespVO,
  optionCode: number,
  value: number | null | undefined
) {
  updateSalaryOptionValue(record, optionCode, value)
  handleOptionChange(record.id)
}

/** 标记员工工资已修改 */
function handleOptionChange(employeeRecordId?: number) {
  if (!employeeRecordId) {
    return
  }
  editedEmployeeIdSet.value.add(employeeRecordId)
  editedEmployeeIdSet.value = new Set(editedEmployeeIdSet.value)
  edited.value = true
}

/** 关闭弹窗前确认未保存的修改 */
async function handleBeforeClose(done: () => void) {
  if (!edited.value) {
    done()
    return
  }
  try {
    await message.confirm('当前修改尚未保存，确定放弃编辑吗？')
  } catch {
    return
  }
  edited.value = false
  done()
}

/** 放弃编辑 */
async function handleCancel() {
  if (!edited.value) {
    dialogVisible.value = false
    return
  }
  try {
    await message.confirm('当前修改尚未保存，确定放弃编辑吗？')
  } catch {
    return
  }
  edited.value = false
  dialogVisible.value = false
}

/** 保存批量编辑 */
async function submitForm() {
  // 提交请求
  loading.value = true
  try {
    await updateSalaryMonthEmployeeRecordList(
      list.value
        .filter((item) => item.id && editedEmployeeIdSet.value.has(item.id))
        .map((item) => ({
          id: item.id,
          optionValues: item.optionValues || []
        }))
    )
    message.success(t('common.updateSuccess'))
    edited.value = false
    editedEmployeeIdSet.value = new Set()
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    loading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :before-close="handleBeforeClose"
    :close-on-click-modal="false"
    :fullscreen="false"
    title="在线编辑工资"
    width="calc(100vw - 32px)"
  >
    <!-- 员工工资列表 -->
    <ElTable v-loading="loading" :data="list" border height="calc(100vh - 300px)">
      <ElTableColumn fixed="left" label="员工姓名" min-width="130" prop="employeeName" />
      <ElTableColumn fixed="left" label="工号" prop="jobNumber" width="120" />
      <ElTableColumn fixed="left" label="部门" min-width="130" prop="deptName" />
      <ElTableColumn fixed="left" label="岗位" min-width="130" prop="postName" />
      <ElTableColumn
        v-for="option in editableOptions"
        :key="option.code"
        :label="option.name"
        align="center"
        min-width="150"
      >
        <template #default="scope">
          <ElInputNumber
            :model-value="getSalaryOptionNumberValue(scope.row, option.code)"
            :controls="false"
            :max="100000000"
            :min="0"
            :precision="2"
            class="!w-1/1"
            @update:model-value="(value) => handleOptionUpdate(scope.row, option.code, value)"
          />
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 表单按钮 -->
    <template #footer>
      <ElButton
        :disabled="loading || editedEmployeeIdSet.size === 0"
        type="primary"
        @click="submitForm"
      >
        保 存
      </ElButton>
      <ElButton @click="handleCancel">放弃编辑</ElButton>
    </template>
  </Dialog>
</template>
