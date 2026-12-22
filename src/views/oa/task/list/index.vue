<!-- 任务列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { OaTaskRespVO } from '@/api/oa/task'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteTask, getPublishedTaskPage } from '@/api/oa/task'
import { formatDate, dateTimeColumnFormatter } from '@/utils/date'
import { getTaskStatusProgress } from '@/views/oa/utils'

import { OaTaskDetail } from '../components'
import OaTaskForm from './modules/oa-task-form.vue'

defineOptions({ name: 'OaTaskList' })

const message = useMessage()
const { t } = useI18n()
const loading = ref(true)
const list = ref<OaTaskRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  type: undefined,
  status: undefined,
  canceled: undefined,
  publishTime: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaTaskForm>>()
const detailRef = ref<InstanceType<typeof OaTaskDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPublishedTaskPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑任务 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看任务详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id, 'published')
}

/** 删除发布的任务 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteTask(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【协作】日程、任务、计划与汇报"
    url="https://doc.iocoder.cn/oa/collaboration/work/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" class="-mb-15px">
      <ElFormItem label="任务标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          clearable
          class="!w-240px"
          placeholder="请输入任务标题"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="任务类型" prop="type">
        <ElSelect v-model="queryParams.type" clearable class="!w-240px" placeholder="请选择类型">
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_TASK_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="任务状态" prop="status">
        <ElSelect v-model="queryParams.status" clearable class="!w-240px" placeholder="请选择状态">
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_TASK_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="取消状态" prop="canceled">
        <ElSelect
          v-model="queryParams.canceled"
          clearable
          class="!w-240px"
          placeholder="请选择状态"
        >
          <ElOption label="正常" :value="false" />
          <ElOption label="已取消" :value="true" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发布时间" prop="publishTime">
        <ElDatePicker
          v-model="queryParams.publishTime"
          class="!w-360px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton v-hasPermi="['oa:task:create']" plain type="primary" @click="handleForm()">
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 任务列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="任务标题" prop="title" min-width="200" show-overflow-tooltip>
        <template #default="scope">
          <ElLink type="primary" :underline="false" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </ElLink>
          <ElTag v-if="scope.row.top" class="ml-6px" size="small" type="danger">置顶</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" prop="type" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_TASK_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="接收人" min-width="160" show-overflow-tooltip>
        <template #default="scope">
          {{
            scope.row.receivers
              ?.map((receiver) => receiver.userName)
              .filter(Boolean)
              .join('、')
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="总体状态" width="105">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_TASK_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="进度" min-width="150">
        <template #default="scope">
          <ElProgress :percentage="getTaskStatusProgress(scope.row.status)" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="任务周期" min-width="220">
        <template #default="scope">
          {{ formatDate(scope.row.startTime, 'YYYY-MM-DD') }}
          至 {{ formatDate(scope.row.endTime, 'YYYY-MM-DD') }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="取消状态" width="90">
        <template #default="scope">
          <ElTag :type="scope.row.canceled ? 'danger' : 'success'">
            {{ scope.row.canceled ? '已取消' : '正常' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="发布人" prop="publisherUserName" min-width="100" />
      <ElTableColumn label="发布部门" prop="publisherDeptName" min-width="120" />
      <ElTableColumn
        label="发布时间"
        prop="publishTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            v-hasPermi="['oa:task:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['oa:task:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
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

  <OaTaskForm ref="formRef" @success="handleRefresh" />
  <!-- 任务详情 -->
  <OaTaskDetail ref="detailRef" @success="handleRefresh" />
</template>
