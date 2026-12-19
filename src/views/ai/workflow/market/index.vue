<!-- 工作流广场：浏览同租户公开的工作流，可以运行、查看运行记录、复制 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { AiWorkflowRespVO } from '@/api/ai/workflow'

import { getWorkflowMarketPage, getWorkflowVersionGraph } from '@/api/ai/workflow'
import { CommonStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { MarketCard } from '@/views/ai/components'
import { parseWorkflowGraph } from '@/views/ai/workflow/utils'

import { WorkflowRunDrawer, WorkflowRunRecordList } from '../components'

defineOptions({ name: 'AiWorkflowMarket' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const list = ref<AiWorkflowRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>()
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkflowMarketPage(queryParams)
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

/** 是否可以正式运行：启用并且已发布 */
function isRunnable(row: AiWorkflowRespVO) {
  return row.status === CommonStatusEnum.ENABLE && !!row.version
}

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

/** 复制：进入新增页，带入来源的名称、备注和画布，保存后才创建 */
async function handleCopy(row: AiWorkflowRespVO) {
  await push({ name: 'AiWorkflowCreate', query: { copyId: row.id } })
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
      <el-row :gutter="16">
        <el-col
          v-for="item in list"
          :key="item.id"
          :xs="24"
          :sm="12"
          :lg="8"
          :xl="6"
          class="mb-16px"
        >
          <MarketCard :title="item.name" :description="item.remark" icon="ep:share">
            <template #meta>
              <el-tag v-if="item.version" type="success" size="small" class="flex-shrink-0">
                已发布 v{{ item.version }}
              </el-tag>
              <el-tag v-else type="info" size="small" class="flex-shrink-0">未发布</el-tag>
              <el-tag
                v-if="item.status !== CommonStatusEnum.ENABLE"
                type="danger"
                size="small"
                class="flex-shrink-0"
              >
                已停用
              </el-tag>
              <span class="flex-shrink-0">
                节点 {{ item.nodeCount ?? 0 }} · 连线 {{ item.edgeCount ?? 0 }}
              </span>
              <span class="min-w-0 truncate" :title="item.code">{{ item.code }}</span>
            </template>
            <template #actions>
              <!-- 所属用户 + 更新时间 -->
              <div class="mr-auto min-w-0 text-12px leading-18px">
                <div
                  class="truncate text-[var(--el-text-color-secondary)]"
                  :title="item.userNickname"
                >
                  {{ item.userNickname }}
                </div>
                <div class="text-[var(--el-text-color-placeholder)]">
                  {{ formatDate(item.updateTime!, 'YYYY-MM-DD HH:mm') }}
                </div>
              </div>
              <el-button
                type="primary"
                link
                :disabled="!isRunnable(item)"
                @click="openRun(item)"
                v-hasPermi="['ai:workflow:test']"
              >
                运行
              </el-button>
              <el-button type="primary" link @click="recordListRef?.open(item.id, item.name)">
                运行记录
              </el-button>
              <el-button
                type="primary"
                link
                @click="handleCopy(item)"
                v-hasPermi="['ai:workflow:create']"
              >
                复制
              </el-button>
            </template>
          </MarketCard>
        </el-col>
      </el-row>
      <el-empty v-if="!loading && list.length === 0" description="广场里还没有公开的工作流" />
    </div>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :page-sizes="[12, 24, 48]"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 运行抽屉：正式运行线上版本 -->
  <WorkflowRunDrawer ref="runDrawerRef" />
  <!-- 运行记录：查看工作流的历史运行 -->
  <WorkflowRunRecordList ref="recordListRef" />
</template>
