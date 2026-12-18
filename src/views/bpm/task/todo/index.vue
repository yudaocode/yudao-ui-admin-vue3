<!-- 待办任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmCategoryRespVO } from '@/api/bpm/category'
import type { BpmTaskPageReqVO, BpmTaskRespVO } from '@/api/bpm/task'

import { getSimpleCategoryList } from '@/api/bpm/category'
import { getSimpleProcessDefinitionList } from '@/api/bpm/definition'
import { getTaskRevisionPage, getTaskTodoPage } from '@/api/bpm/task'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmTodoTask' })

const { push } = useRouter()

const activeTab = ref('approval')
const revisionLoading = ref(false)
const revisionList = ref<any[]>([])
const revisionTotal = ref(0)
const revisionQueryParams = reactive<BpmTaskPageReqVO>({ pageNo: 1, pageSize: 10 })
const loading = ref(true)
const total = ref(0)
const list = ref<BpmTaskRespVO[]>([])
const processDefinitionList = ref<any[]>([])
const queryParams = reactive<BpmTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  category: undefined,
  processDefinitionKey: '',
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const categoryList = ref<BpmCategoryRespVO[]>([])
const showPopover = ref(false) // 高级筛选是否展示

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTaskTodoPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 刷新待我修改的任务列表 */
async function handleRevisionRefresh() {
  revisionLoading.value = true
  try {
    const data = await getTaskRevisionPage(revisionQueryParams)
    revisionList.value = data.list
    revisionTotal.value = data.total
  } finally {
    revisionLoading.value = false
  }
}

/** 切换 Tab，刷新对应列表 */
function handleTabChange() {
  if (activeTab.value === 'revision') {
    handleRevisionRefresh()
  } else {
    handleRefresh()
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

/** 办理任务 */
function handleAudit(row: any) {
  push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstance.id,
      taskId: row.id
    }
  })
}

/** 修改退回的任务 */
function handleRevision(row: any) {
  push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstanceId,
      taskId: row.id
    }
  })
}

/** 激活时刷新当前 Tab 的列表 */
onActivated(handleTabChange)

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  categoryList.value = await getSimpleCategoryList()
  processDefinitionList.value = await getSimpleProcessDefinitionList()
})
</script>

<template>
  <DocAlert title="审批通过、不通过、驳回" url="https://doc.iocoder.cn/bpm/task-todo-done/" />
  <DocAlert title="审批加签、减签" url="https://doc.iocoder.cn/bpm/sign/" />
  <DocAlert title="审批转办、委派、抄送" url="https://doc.iocoder.cn/bpm/task-delegation-and-cc/" />
  <DocAlert title="审批加签、减签" url="https://doc.iocoder.cn/bpm/sign/" />

  <ContentWrap>
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane label="待我审批" name="approval" />
      <el-tab-pane label="待我修改" name="revision" />
    </el-tabs>
  </ContentWrap>

  <!-- 搜索 -->
  <ContentWrap v-if="activeTab === 'approval'">
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入任务名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
      </el-form-item>
      <el-form-item label="" prop="category" class="absolute right-130px">
        <el-select
          v-model="queryParams.category"
          placeholder="请选择流程分类"
          clearable
          class="!w-155px"
          @change="handleQuery"
        >
          <el-option
            v-for="category in categoryList"
            :key="category.code"
            :label="category.name"
            :value="category.code"
          />
        </el-select>
      </el-form-item>
      <!-- 高级筛选 -->
      <el-form-item class="absolute right-0">
        <el-popover
          :visible="showPopover"
          persistent
          :width="400"
          :show-arrow="false"
          placement="bottom-end"
        >
          <template #reference>
            <el-button @click="showPopover = !showPopover">
              <Icon icon="ep:plus" class="mr-5px" />高级筛选
            </el-button>
          </template>
          <el-form-item
            label="所属流程"
            class="font-bold"
            label-position="top"
            prop="processDefinitionKey"
          >
            <el-select
              v-model="queryParams.processDefinitionKey"
              placeholder="请选择流程定义"
              clearable
              @change="handleQuery"
              class="!w-390px"
            >
              <el-option
                v-for="item in processDefinitionList"
                :key="item.key"
                :label="item.name"
                :value="item.key"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="发起时间" class="font-bold" label-position="top" prop="createTime">
            <el-date-picker
              v-model="queryParams.createTime"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
              class="w-240px!"
            />
          </el-form-item>
          <el-form-item class="font-bold" label-position="top">
            <div class="flex justify-end w-full">
              <el-button @click="handleReset">清空</el-button>
              <el-button @click="showPopover = false">取消</el-button>
              <el-button type="primary" @click="handleQuery">确认</el-button>
            </div>
          </el-form-item>
        </el-popover>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap v-if="activeTab === 'approval'">
    <el-table v-loading="loading" :data="list">
      <el-table-column align="center" label="流程" prop="processInstance.name" width="180" />
      <el-table-column label="摘要" prop="processInstance.summary" width="180">
        <template #default="scope">
          <div
            class="flex flex-col"
            v-if="scope.row.processInstance.summary && scope.row.processInstance.summary.length > 0"
          >
            <div v-for="(item, index) in scope.row.processInstance.summary" :key="index">
              <el-text type="info"> {{ item.key }} : {{ item.value }} </el-text>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column
        align="center"
        label="发起人"
        prop="processInstance.startUser.nickname"
        width="100"
      />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="发起时间"
        prop="processInstance.createTime"
        width="180"
      />
      <el-table-column align="center" label="当前任务" prop="name" width="180" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="任务时间"
        prop="createTime"
        width="180"
      />
      <el-table-column
        align="center"
        label="流程编号"
        prop="processInstanceId"
        :show-overflow-tooltip="true"
      />
      <el-table-column align="center" label="任务编号" prop="id" :show-overflow-tooltip="true" />
      <el-table-column align="center" label="操作" fixed="right" width="80">
        <template #default="scope">
          <el-button link type="primary" @click="handleAudit(scope.row)">办理</el-button>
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

  <!-- 待我修改列表 -->
  <ContentWrap v-else>
    <el-table v-loading="revisionLoading" :data="revisionList" empty-text="暂无待修改任务">
      <el-table-column align="center" label="流程" prop="processInstance.name" min-width="180" />
      <el-table-column
        align="center"
        label="发起人"
        prop="processInstance.startUser.nickname"
        width="120"
      />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="发起时间"
        prop="processInstance.createTime"
        width="180"
      />
      <el-table-column align="center" label="当前审批节点" prop="name" min-width="180" />
      <el-table-column
        align="center"
        label="退回原因"
        prop="reason"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column
        align="center"
        label="流程编号"
        prop="processInstanceId"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column
        align="center"
        label="任务编号"
        prop="id"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column align="center" label="操作" fixed="right" width="100">
        <template #default="scope">
          <el-button link type="primary" @click="handleRevision(scope.row)">修改</el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:limit="revisionQueryParams.pageSize"
      v-model:page="revisionQueryParams.pageNo"
      :total="revisionTotal"
      @pagination="handleRevisionRefresh"
    />
  </ContentWrap>
</template>
