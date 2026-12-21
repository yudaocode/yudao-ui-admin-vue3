<!-- 定时任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { JobPageReqVO, JobRespVO } from '@/api/infra/job'

import {
  deleteJob,
  deleteJobList,
  exportJob,
  getJobPage,
  syncJob,
  triggerJob,
  updateJobStatus
} from '@/api/infra/job'
import { DICT_TYPE, InfraJobStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'

import JobDetail from './modules/detail.vue'
import JobForm from './modules/form.vue'

defineOptions({ name: 'InfraJob' })

const { t } = useI18n()
const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<JobRespVO[]>([])
const queryParams = reactive<JobPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  handlerName: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const syncLoading = ref(false)
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof JobForm>>()
const detailRef = ref<InstanceType<typeof JobDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getJobPage(queryParams)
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

/** 查看定时任务详情 */
function handleDetail(id: number) {
  return detailRef.value?.open(id)
}

/** 删除定时任务 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteJob(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的定时任务编号 */
function handleRowCheckboxChange(rows: JobRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除定时任务 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteJobList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出定时任务 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportJob(queryParams)
    download.excel(data, '定时任务.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 同步定时任务到 Quartz */
async function handleSyncJob() {
  try {
    await message.confirm('确认要同步所有任务到调度器?', t('common.reminder'))
  } catch {
    return
  }
  syncLoading.value = true
  try {
    await syncJob()
    message.success('同步成功')
    await handleRefresh()
  } finally {
    syncLoading.value = false
  }
}

/** 开启或暂停定时任务 */
async function handleChangeStatus(row: JobRespVO) {
  const text = row.status === InfraJobStatusEnum.STOP ? '开启' : '关闭'
  try {
    await message.confirm(
      '确认要' + text + '定时任务编号为"' + row.id + '"的数据项?',
      t('common.reminder')
    )
  } catch {
    return
  }
  const status =
    row.status === InfraJobStatusEnum.STOP ? InfraJobStatusEnum.NORMAL : InfraJobStatusEnum.STOP
  await updateJobStatus(row.id, status)
  message.success(text + '成功')
  // 刷新列表
  await handleRefresh()
}

/** 处理「更多」下拉的操作 */
function handleCommand(command: string, row: JobRespVO) {
  switch (command) {
    case 'handleRun':
      return handleRun(row)
    case 'handleDetail':
      handleDetail(row.id)
      break
    case 'handleJobLog':
      handleJobLog(row.id)
      break
    default:
      break
  }
}

/** 立即执行一次定时任务 */
async function handleRun(row: JobRespVO) {
  try {
    await message.confirm('确认要立即执行一次' + row.name + '?', t('common.reminder'))
  } catch {
    return
  }
  // 发起执行
  await triggerJob(row.id)
  message.success('执行成功')
  // 刷新列表
  await handleRefresh()
}

/** 跳转定时任务日志，带任务编号时只看该任务 */
function handleJobLog(id?: number) {
  push({ name: 'InfraJobLog', query: id ? { id } : undefined })
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <doc-alert title="定时任务" url="https://doc.iocoder.cn/job/" />
  <doc-alert title="异步任务" url="https://doc.iocoder.cn/async-task/" />
  <doc-alert title="消息队列" url="https://doc.iocoder.cn/message-queue/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="任务名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入任务名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="任务状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择任务状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_JOB_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="处理器的名字" prop="handlerName">
        <ElInput
          v-model="queryParams.handlerName"
          placeholder="请输入处理器的名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['infra:job:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:job:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:job:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton type="info" plain @click="handleJobLog()" v-hasPermi="['infra:job:query']">
          <Icon icon="ep:zoom-in" class="mr-5px" /> 执行日志
        </ElButton>
        <ElButton
          type="warning"
          plain
          @click="handleSyncJob"
          :loading="syncLoading"
          v-hasPermi="['infra:job:create']"
        >
          <Icon icon="ep:refresh" class="mr-5px" /> 同步任务
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="任务编号" align="center" prop="id" />
      <ElTableColumn label="任务名称" align="center" prop="name" />
      <ElTableColumn label="任务状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_JOB_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="处理器的名字" align="center" prop="handlerName" />
      <ElTableColumn label="处理器的参数" align="center" prop="handlerParam" />
      <ElTableColumn label="CRON 表达式" align="center" prop="cronExpression" />
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            type="primary"
            link
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:job:update']"
          >
            修改
          </ElButton>
          <ElButton
            type="primary"
            link
            @click="handleChangeStatus(scope.row)"
            v-hasPermi="['infra:job:update']"
          >
            {{ scope.row.status === InfraJobStatusEnum.STOP ? '开启' : '暂停' }}
          </ElButton>
          <ElButton
            type="danger"
            link
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:job:delete']"
          >
            删除
          </ElButton>
          <ElDropdown
            @command="(command: string) => handleCommand(command, scope.row)"
            v-hasPermi="['infra:job:trigger', 'infra:job:query']"
          >
            <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="handleRun" v-if="checkPermi(['infra:job:trigger'])">
                  执行一次
                </ElDropdownItem>
                <ElDropdownItem command="handleDetail" v-if="checkPermi(['infra:job:query'])">
                  任务详细
                </ElDropdownItem>
                <ElDropdownItem command="handleJobLog" v-if="checkPermi(['infra:job:query'])">
                  调度日志
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：新增/修改 -->
  <JobForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <JobDetail ref="detailRef" />
</template>
