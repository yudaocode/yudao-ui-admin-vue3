<!-- 我的工作流列表页：可新建、设计、运行、公开、删除；公开的工作流在独立的「工作流广场」浏览 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'
import {
  deleteWorkflow,
  getWorkflowMyPage,
  getWorkflowVersionGraph,
  updateWorkflowPublicStatus
} from '@/api/ai1/workflow'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { WorkflowRunDrawer, WorkflowRunRecordList, WorkflowVersionList } from '../components'
import { parseWorkflowGraph } from '@/views/ai1/workflow/utils'

defineOptions({ name: 'AiWorkflow' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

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
const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>()
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>()
const versionListRef = ref<InstanceType<typeof WorkflowVersionList>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkflowMyPage(queryParams)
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

/** 新增或编辑工作流 */
async function handleForm(type: string, id?: number) {
  if (type === 'create') {
    await push({ name: 'AiWorkflowCreate' })
  } else {
    await push({
      name: 'AiWorkflowUpdate',
      params: { id, type }
    })
  }
}

/** 是否可以正式运行：启用并且已发布 */
const isRunnable = (row: AiWorkflowRespVO) =>
  row.status === CommonStatusEnum.ENABLE && !!row.version

/** 正式运行：读取线上版本的图，按开始节点参数填写后运行 */
async function openRun(row: AiWorkflowRespVO) {
  const graph = await getWorkflowVersionGraph(row.id)
  if (!graph) {
    message.warning('工作流还没有发布，请先发布版本')
    return
  }
  runDrawerRef.value?.open({
    mode: 'run',
    graph: parseWorkflowGraph(graph),
    workflowId: row.id,
    workflowName: row.name
  })
}

/** 「更多」下拉的操作 */
async function handleCommand(command: string, row: AiWorkflowRespVO) {
  switch (command) {
    case 'version':
      versionListRef.value?.open({
        workflowId: row.id,
        workflowName: row.name,
        onlineVersion: row.version,
        restorable: true
      })
      break
    case 'copy':
      await handleCopy(row)
      break
    case 'public':
      await handlePublicStatus(row, true)
      break
    case 'private':
      await handlePublicStatus(row, false)
      break
    case 'delete':
      await handleDelete(row)
      break
  }
}

/** 复制：进入新增页，带入来源的名称、备注和画布，保存后才创建 */
async function handleCopy(row: AiWorkflowRespVO) {
  await push({ name: 'AiWorkflowCreate', query: { copyId: row.id } })
}

/** 公开到广场、取消公开 */
async function handlePublicStatus(row: AiWorkflowRespVO, publicStatus: boolean) {
  try {
    await message.confirm(
      publicStatus
        ? `确认把工作流【${row.name}】公开到广场吗？公开后同租户用户可以运行、复制它的线上版本。`
        : `确认取消公开工作流【${row.name}】吗？取消后其他用户不能再运行、复制。`
    )
  } catch {
    return
  }
  await updateWorkflowPublicStatus(row.id, publicStatus)
  message.success(publicStatus ? '已公开到广场' : '已取消公开')
  await handleRefresh()
}

/** 删除工作流 */
async function handleDelete(row: AiWorkflowRespVO) {
  try {
    // 删除的二次确认
    await message.delConfirm(`是否确认删除工作流【${row.name}】？`)
    // 发起删除
    await deleteWorkflow(row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 打开工作流广场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  push({ name: 'AiWorkflowMarket' })
}

let activated = false // 是否已激活过：首次激活紧随挂载，列表已由 onMounted 查询

/** 从设计页返回时刷新：列表页被缓存，发布、保存后的状态需要重新读取 */
function handleActivated() {
  if (!activated) {
    activated = true
    return
  }
  handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
onActivated(handleActivated)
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
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['ai1:workflow:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button @click="handleMarket">
          <Icon icon="ep:shop" class="mr-5px" /> 工作流广场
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
      <el-table-column label="操作" align="center" fixed="right" width="240">
        <template #default="scope">
          <div class="flex flex-nowrap items-center justify-center">
            <el-button
              type="primary"
              link
              @click="handleForm('update', scope.row.id)"
              v-hasPermi="['ai1:workflow:update']"
            >
              修改
            </el-button>
            <el-button
              type="primary"
              link
              :disabled="!isRunnable(scope.row)"
              @click="openRun(scope.row)"
              v-hasPermi="['ai1:workflow:test']"
            >
              运行
            </el-button>
            <el-button
              type="primary"
              link
              @click="recordListRef?.open(scope.row.id, scope.row.name)"
            >
              运行记录
            </el-button>
            <el-dropdown class="ml-12px" @command="(command) => handleCommand(command, scope.row)">
              <el-button type="primary" link> <Icon icon="ep:d-arrow-right" /> 更多 </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="version">版本</el-dropdown-item>
                  <el-dropdown-item v-if="checkPermi(['ai1:workflow:create'])" command="copy">
                    复制
                  </el-dropdown-item>
                  <template v-if="checkPermi(['ai1:workflow:update'])">
                    <el-dropdown-item v-if="scope.row.publicStatus" command="private">
                      取消公开
                    </el-dropdown-item>
                    <el-dropdown-item v-else command="public" :disabled="!scope.row.version">
                      公开到广场
                    </el-dropdown-item>
                  </template>
                  <el-dropdown-item
                    v-if="checkPermi(['ai1:workflow:delete'])"
                    command="delete"
                    divided
                  >
                    <span class="text-[var(--el-color-danger)]">删除</span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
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

  <!-- 运行抽屉：正式运行线上版本 -->
  <WorkflowRunDrawer ref="runDrawerRef" />
  <!-- 运行记录：查看工作流的历史运行 -->
  <WorkflowRunRecordList ref="recordListRef" />
  <!-- 版本：版本列表、画布快照、恢复为草稿；恢复后刷新列表 -->
  <WorkflowVersionList ref="versionListRef" @restored="handleRefresh" />
</template>
