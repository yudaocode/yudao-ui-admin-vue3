<!-- 工作流管理列表页：控制台查看租户内全部工作流、版本与运行记录，可以把已公开的工作流下架 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { AiWorkflowRespVO } from '@/api/ai/workflow'

import { getWorkflowPage, updateWorkflowPublicStatus } from '@/api/ai/workflow'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'

import { WorkflowRunRecordList, WorkflowVersionList } from '../components'

defineOptions({ name: 'AiWorkflowManager' })

const message = useMessage()

const loading = ref(true)
const list = ref<AiWorkflowRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  code: undefined,
  published: undefined,
  publicStatus: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>()
const versionListRef = ref<InstanceType<typeof WorkflowVersionList>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkflowPage(queryParams)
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

/** 重置按钮操作 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看版本：控制台只读，不能恢复为草稿 */
function openVersion(row: AiWorkflowRespVO) {
  versionListRef.value?.open({
    workflowId: row.id,
    workflowName: row.name,
    onlineVersion: row.version,
    restorable: false
  })
}

/** 下架：取消公开，所有者可以重新公开 */
async function handleUnpublic(row: AiWorkflowRespVO) {
  try {
    await message.confirm(
      `确认把工作流【${row.name}】从广场下架吗？下架后其他用户不能再运行、复制，所有者可以重新公开。`
    )
  } catch {
    return
  }
  await updateWorkflowPublicStatus(row.id, false)
  message.success('已下架')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入工作流名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="标识" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入工作流标识"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="发布状态" prop="published">
        <el-select
          v-model="queryParams.published"
          placeholder="请选择发布状态"
          clearable
          class="!w-240px"
        >
          <el-option label="已发布" :value="true" />
          <el-option label="未发布" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item label="公开状态" prop="publicStatus">
        <el-select
          v-model="queryParams.publicStatus"
          placeholder="请选择公开状态"
          clearable
          class="!w-240px"
        >
          <el-option label="已公开" :value="true" />
          <el-option label="未公开" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button plain @click="recordListRef?.open()">
          <Icon icon="ep:list" class="mr-5px" /> 全部运行记录
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="名称" prop="name" min-width="140" />
      <el-table-column label="标识" prop="code" min-width="140" />
      <el-table-column label="备注" prop="remark" min-width="160" />
      <el-table-column label="所属用户" align="center" min-width="100">
        <template #default="scope">
          {{ scope.row.userNickname || scope.row.userId }}
        </template>
      </el-table-column>
      <el-table-column label="节点 / 连线" align="center" width="100">
        <template #default="scope">
          {{ scope.row.nodeCount ?? 0 }} / {{ scope.row.edgeCount ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="发布状态" align="center" width="105">
        <template #default="scope">
          <el-tag v-if="scope.row.version" type="success">已发布 v{{ scope.row.version }}</el-tag>
          <el-tag v-else type="info">未发布</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="公开状态" align="center" width="90">
        <template #default="scope">
          <el-tag v-if="scope.row.publicStatus" type="primary">已公开</el-tag>
          <el-tag v-else type="info">未公开</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" width="70">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="170"
      />
      <el-table-column label="操作" align="center" fixed="right" width="190">
        <template #default="scope">
          <el-button link type="primary" @click="openVersion(scope.row)">版本</el-button>
          <el-button link type="primary" @click="recordListRef?.open(scope.row.id, scope.row.name)">
            运行记录
          </el-button>
          <el-button
            link
            type="danger"
            :disabled="!scope.row.publicStatus"
            @click="handleUnpublic(scope.row)"
          >
            下架
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 运行记录：查看工作流的历史运行 -->
  <WorkflowRunRecordList ref="recordListRef" />
  <!-- 版本：版本列表、画布快照；控制台只读 -->
  <WorkflowVersionList ref="versionListRef" />
</template>
