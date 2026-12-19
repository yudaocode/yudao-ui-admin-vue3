<!-- 定时任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { AiAutomationPageReqVO, AiAutomationRespVO } from '@/api/ai/automation'

import {
  deleteAutomation,
  executeAutomation,
  getAutomationPage,
  updateAutomationStatus
} from '@/api/ai/automation'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import AutomationForm from './modules/form.vue'
import AutomationLogList from './modules/log-list.vue'

defineOptions({ name: 'AiAutomation' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<AiAutomationRespVO[]>([])
const queryParams = reactive<AiAutomationPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  targetType: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof AutomationForm>>()
const logListRef = ref<InstanceType<typeof AutomationLogList>>()
const executingId = ref<number>() // 正在提交「执行一次」的任务编号

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAutomationPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑定时任务 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除定时任务 */
async function handleDelete(row: AiAutomationRespVO) {
  try {
    await message.delConfirm(`是否确认删除任务【${row.name}】？执行日志会一起删除。`)
    // 发起删除
    await deleteAutomation(row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 启用、暂停定时任务 */
async function handleStatusChange(row: AiAutomationRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要启用任务【${row.name}】吗？启用后按 Cron 定时执行。`
        : `确认要暂停任务【${row.name}】吗？暂停后不再定时执行，仍可以手动执行一次。`
    )
    await updateAutomationStatus(row.id, row.status)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 执行「更多」下拉中的操作 */
function handleCommand(command: string | number | object, row: AiAutomationRespVO) {
  switch (command) {
    case 'handleExecute':
      handleExecute(row)
      break
    case 'handleLog':
      handleLog(row)
      break
    default:
      break
  }
}

/** 执行一次定时任务：异步执行，打开执行日志查看结果 */
async function handleExecute(row: AiAutomationRespVO) {
  if (executingId.value === row.id) {
    return
  }
  try {
    await message.confirm(`确认要立即执行一次任务【${row.name}】吗？`)
  } catch {
    return
  }
  executingId.value = row.id
  try {
    await executeAutomation(row.id)
    message.success('已开始执行，可在执行日志中查看结果')
    logListRef.value?.open(row)
    await handleRefresh()
  } finally {
    executingId.value = undefined
  }
}

/** 查看执行日志 */
function handleLog(row: AiAutomationRespVO) {
  logListRef.value?.open(row)
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="AI 定时任务" url="https://doc.iocoder.cn/ai/automation/" />
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="任务名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入任务名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="执行对象" prop="targetType">
        <el-select
          v-model="queryParams.targetType"
          placeholder="请选择执行对象"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TARGET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button v-hasPermi="['ai:automation:create']" type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="任务编号" align="center" prop="id" width="100" />
      <el-table-column label="任务名称" align="center" prop="name" min-width="160" />
      <el-table-column label="执行对象" align="center" prop="targetType" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_AUTOMATION_TARGET_TYPE" :value="scope.row.targetType" />
        </template>
      </el-table-column>
      <el-table-column label="对象名称" align="center" prop="targetName" min-width="140" />
      <el-table-column label="CRON 表达式" align="center" prop="cronExpression" min-width="140" />
      <el-table-column label="推送渠道" align="center" prop="notifyChannelName" min-width="120" />
      <el-table-column
        label="最近执行时间"
        align="center"
        prop="lastExecuteTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="最近执行状态" align="center" prop="lastExecuteStatus" width="110">
        <template #default="scope">
          <DictTag
            :type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS"
            :value="scope.row.lastExecuteStatus"
          />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai:automation:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="170" fixed="right">
        <template #default="scope">
          <el-button
            v-hasPermi="['ai:automation:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['ai:automation:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </el-button>
          <el-dropdown
            v-hasPermi="['ai:automation:execute', 'ai:automation:query']"
            class="ml-12px"
            @command="(command) => handleCommand(command, scope.row)"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-if="checkPermi(['ai:automation:execute'])"
                  command="handleExecute"
                  :disabled="executingId === scope.row.id"
                >
                  执行一次
                </el-dropdown-item>
                <el-dropdown-item v-if="checkPermi(['ai:automation:query'])" command="handleLog">
                  执行日志
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <AutomationForm ref="formRef" @success="handleRefresh" />
  <!-- 执行日志弹窗 -->
  <AutomationLogList ref="logListRef" />
</template>
