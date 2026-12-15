<!-- 定时任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { AiAutomationPageReqVO, AiAutomationRespVO } from '@/api/ai1/automation'

import {
  deleteAutomation,
  executeAutomation,
  getAutomationPage,
  updateAutomationStatus
} from '@/api/ai1/automation'
import { CommonStatusEnum } from '@/utils/constants'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'

import AutomationForm from './modules/form.vue'
import AutomationLogDrawer from './modules/log-drawer.vue'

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
const logRef = ref<InstanceType<typeof AutomationLogDrawer>>()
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
  formRef.value?.open(id)
}

/** 删除定时任务 */
async function handleDelete(row: AiAutomationRespVO) {
  try {
    await message.delConfirm(`是否确认删除任务【${row.name}】？执行日志会一起删除。`)
    await deleteAutomation(row.id)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 查看执行日志 */
function handleLog(row: AiAutomationRespVO) {
  logRef.value?.open(row)
}

/** 立即执行一次：异步执行，打开执行日志查看结果 */
async function handleExecute(row: AiAutomationRespVO) {
  try {
    await message.confirm(`确认立即执行一次任务【${row.name}】吗？`)
  } catch {
    return
  }
  executingId.value = row.id
  try {
    await executeAutomation(row.id)
    message.success('已开始执行，可在执行日志中查看结果')
    logRef.value?.open(row)
    await handleRefresh()
  } finally {
    executingId.value = undefined
  }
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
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
        <el-select v-model="queryParams.targetType" placeholder="全部" clearable class="!w-240px">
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
        <el-button
          v-hasPermi="['ai1:automation:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增任务
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="任务名称" min-width="190">
        <template #default="{ row }">
          <div class="truncate text-14px leading-20px" :title="row.name">{{ row.name }}</div>
          <div
            v-if="row.description"
            class="truncate text-12px leading-18px text-[var(--el-text-color-secondary)]"
            :title="row.description"
          >
            {{ row.description }}
          </div>
        </template>
      </el-table-column>
      <!-- TODO @AI：按照项目的风格额，一般不会这么搞噢，简化下； -->
      <el-table-column label="执行对象" min-width="190">
        <template #default="{ row }">
          <div class="flex items-center gap-6px">
            <DictTag :type="DICT_TYPE.AI_AUTOMATION_TARGET_TYPE" :value="row.targetType" />
            <span v-if="row.targetName" class="truncate" :title="row.targetName">
              {{ row.targetName }}
            </span>
            <span v-else class="text-[var(--el-color-danger)]">已删除（#{{ row.targetId }}）</span>
          </div>
        </template>
      </el-table-column>
      <!-- TODO @AI：感觉这个字段，要不要补展示噢？搞了的话，xxl-job 不好搞；这个字段就不要把。 -->
      <el-table-column label="Cron / 下次执行" min-width="170">
        <template #default="{ row }">
          <div class="font-mono text-13px leading-20px">{{ row.cronExpression }}</div>
          <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
            {{
              row.status === CommonStatusEnum.ENABLE
                ? row.nextExecuteTime
                  ? `下次 ${formatDate(row.nextExecuteTime, 'YYYY-MM-DD HH:mm')}`
                  : '没有下次执行'
                : '已暂停'
            }}
          </div>
        </template>
      </el-table-column>
      <!-- TODO @AI：按照项目的风格额，一般不会这么搞噢，简化下； -->
      <el-table-column label="结果推送渠道" min-width="150">
        <template #default="{ row }">
          <span v-if="row.notifyChannelName" class="truncate" :title="row.notifyChannelName">
            {{ row.notifyChannelName }}
          </span>
          <span v-else-if="row.notifyChannelId" class="text-[var(--el-color-danger)]">
            已删除（#{{ row.notifyChannelId }}）
          </span>
          <span v-else class="text-[var(--el-text-color-placeholder)]">不推送</span>
        </template>
      </el-table-column>
      <!-- TODO @AI：代码风格不太一致，对齐下 job 界面？ -->
      <el-table-column label="最近执行" min-width="160">
        <template #default="{ row }">
          <div v-if="row.lastExecuteTime" class="flex items-center gap-6px">
            <span>{{ formatDate(row.lastExecuteTime, 'MM-DD HH:mm') }}</span>
            <DictTag
              v-if="row.lastExecuteStatus !== undefined && row.lastExecuteStatus !== null"
              :type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS"
              :value="row.lastExecuteStatus"
            />
          </div>
          <span v-else class="text-[var(--el-text-color-placeholder)]">还没有执行</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-switch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai1:automation:update'])"
            @change="handleStatusChange(row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button
            v-hasPermi="['ai1:automation:execute']"
            link
            type="primary"
            :loading="executingId === row.id"
            @click="handleExecute(row)"
          >
            执行一次
          </el-button>
          <el-button
            v-hasPermi="['ai1:automation:query']"
            link
            type="primary"
            @click="handleLog(row)"
          >
            日志
          </el-button>
          <el-button
            v-hasPermi="['ai1:automation:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['ai1:automation:delete']"
            link
            type="danger"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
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
  <!-- 执行日志抽屉 -->
  <AutomationLogDrawer ref="logRef" />
</template>
