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
    await deleteTask(id)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【协作】日程、任务、计划与汇报"
    url="https://doc.iocoder.cn/oa/collaboration/work/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form ref="queryFormRef" :inline="true" :model="queryParams" class="-mb-15px">
      <el-form-item label="任务标题" prop="title">
        <el-input
          v-model="queryParams.title"
          clearable
          class="!w-240px"
          placeholder="请输入任务标题"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="任务类型" prop="type">
        <el-select v-model="queryParams.type" clearable class="!w-240px" placeholder="请选择类型">
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.OA_TASK_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="任务状态" prop="status">
        <el-select v-model="queryParams.status" clearable class="!w-240px" placeholder="请选择状态">
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.OA_TASK_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="取消状态" prop="canceled">
        <el-select
          v-model="queryParams.canceled"
          clearable
          class="!w-240px"
          placeholder="请选择状态"
        >
          <el-option label="正常" :value="false" />
          <el-option label="已取消" :value="true" />
        </el-select>
      </el-form-item>
      <el-form-item label="发布时间" prop="publishTime">
        <el-date-picker
          v-model="queryParams.publishTime"
          class="!w-360px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button v-hasPermi="['oa:task:create']" plain type="primary" @click="handleForm()">
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 任务列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="任务标题" prop="title" min-width="200" show-overflow-tooltip>
        <template #default="scope">
          <el-link type="primary" :underline="false" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </el-link>
          <el-tag v-if="scope.row.top" class="ml-6px" size="small" type="danger">置顶</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="类型" prop="type" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_TASK_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </el-table-column>
      <el-table-column label="接收人" min-width="160" show-overflow-tooltip>
        <template #default="scope">
          {{
            scope.row.receivers
              ?.map((receiver) => receiver.userName)
              .filter(Boolean)
              .join('、')
          }}
        </template>
      </el-table-column>
      <el-table-column label="总体状态" width="105">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="进度" min-width="150">
        <template #default="scope">
          <el-progress :percentage="getTaskStatusProgress(scope.row.status)" />
        </template>
      </el-table-column>
      <el-table-column label="任务周期" min-width="220">
        <template #default="scope">
          {{ formatDate(scope.row.startTime, 'YYYY-MM-DD') }}
          至 {{ formatDate(scope.row.endTime, 'YYYY-MM-DD') }}
        </template>
      </el-table-column>
      <el-table-column label="取消状态" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.canceled ? 'danger' : 'success'">
            {{ scope.row.canceled ? '已取消' : '正常' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布人" prop="publisherUserName" min-width="100" />
      <el-table-column label="发布部门" prop="publisherDeptName" min-width="120" />
      <el-table-column
        label="发布时间"
        prop="publishTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" width="130" fixed="right">
        <template #default="scope">
          <el-button
            v-hasPermi="['oa:task:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-hasPermi="['oa:task:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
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
