<!-- 我的知识库列表页：公开知识库在「知识库市场」浏览 -->
<script setup lang="ts">
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'
import type { FormInstance } from 'element-plus'

import {
  DICT_TYPE,
  KnowledgeRetrievalModeEnum,
  KnowledgeSearchIndexStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteKnowledgeMy, getKnowledgeMyPage, rebuildKnowledgeIndex } from '@/api/ai/knowledge'

import { KnowledgeForm } from '../components'

defineOptions({ name: 'AiKnowledgeConfig' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const list = ref<AiKnowledgeRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 查询列表；silent 为 true 时不显示加载遮罩（重建状态轮询） */
async function handleRefresh(silent = false) {
  if (!silent) {
    loading.value = true
  }
  try {
    const data = await getKnowledgeMyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
    scheduleIndexPolling()
  }
}

let indexPollingTimer: ReturnType<typeof setTimeout> | undefined // 全文索引状态的轮询定时器
/** 有全文索引重建中的库时，每 3 秒静默刷新一次状态，直到全部结束 */
function scheduleIndexPolling() {
  clearTimeout(indexPollingTimer)
  indexPollingTimer = undefined
  if (list.value.some((row) => row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING)) {
    indexPollingTimer = setTimeout(() => handleRefresh(true), 3000)
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof KnowledgeForm>>()
/** 添加/修改操作 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 文档管理：本人始终可新增、编辑、删除文档与分段 */
function handleDocument(row: AiKnowledgeRespVO) {
  router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: row.id } })
}

/** 跳转到文档召回测试页面 */
function handleRetrieval(id: number) {
  router.push({ name: 'AiKnowledgeRetrieval', query: { knowledgeId: id } })
}

/** 更多菜单操作 */
async function handleCommand(command: string, row: AiKnowledgeRespVO) {
  if (command === 'delete') {
    await handleDelete(row)
  } else if (command === 'rebuild') {
    await handleRebuildIndex(row)
  }
}

/** 重建全文索引操作 */
async function handleRebuildIndex(row: AiKnowledgeRespVO) {
  try {
    await message.confirm(
      `确认重建知识库【${row.name}】的全文索引吗？后台重建期间原有索引继续可检索。`
    )
    await rebuildKnowledgeIndex(row.id!)
    message.success('已开始后台重建，可在列表查看状态')
    await handleRefresh()
  } catch {}
}

/** 删除按钮操作 */
async function handleDelete(row: AiKnowledgeRespVO) {
  try {
    const agentTip = row.agentCount ? `被 ${row.agentCount} 个 Agent 引用，` : ''
    await message.delConfirm(`${agentTip}是否确认删除该知识库？`)
    await deleteKnowledgeMy(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 打开知识库市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiKnowledgeMarket' })
}

/** 初始化 */
onMounted(handleRefresh)

/** 卸载 */
onBeforeUnmount(() => {
  clearTimeout(indexPollingTimer)
})
</script>

<template>
  <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="95px"
    >
      <el-form-item label="知识库名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入知识库名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择是否启用"
          clearable
          class="!w-240px"
        >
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
        <el-button type="primary" plain @click="handleForm('create')">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button @click="openMarket">
          <Icon icon="ep:shop" class="mr-5px" /> 知识库市场
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="知识库" min-width="200">
        <template #default="scope">
          <div class="flex items-center">
            <el-avatar :size="32" :src="scope.row.avatar" class="mr-8px flex-shrink-0">
              {{ scope.row.name?.slice(0, 1) }}
            </el-avatar>
            <span class="truncate">{{ scope.row.name }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="检索方式" align="center" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE" :value="scope.row.retrievalMode" />
        </template>
      </el-table-column>
      <el-table-column label="全文索引" align="center" width="100">
        <template #default="scope">
          <DictTag
            v-if="scope.row.retrievalMode !== KnowledgeRetrievalModeEnum.VECTOR"
            :type="DICT_TYPE.AI_KNOWLEDGE_SEARCH_INDEX_STATUS"
            :value="scope.row.searchIndexStatus"
          />
          <span v-else>未使用</span>
        </template>
      </el-table-column>
      <el-table-column label="文档数" align="center" prop="documentCount" width="80" />
      <el-table-column label="引用 Agent" align="center" prop="agentCount" width="100">
        <template #default="scope">{{ scope.row.agentCount ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="向量模型" align="center" prop="embeddingModelName" min-width="220" />
      <el-table-column label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="260px" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row.id)"
            >编辑</el-button
          >
          <el-button link type="primary" @click="handleDocument(scope.row)">文档</el-button>
          <el-button link type="primary" @click="handleRetrieval(scope.row.id)">召回测试</el-button>
          <el-dropdown
            class="ml-12px align-middle"
            @command="(command: string) => handleCommand(command, scope.row)"
          >
            <el-button link type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  command="rebuild"
                  :disabled="
                    scope.row.retrievalMode === KnowledgeRetrievalModeEnum.VECTOR ||
                    scope.row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING
                  "
                >
                  {{
                    scope.row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.FAIL
                      ? '重试全文索引'
                      : '重建全文索引'
                  }}
                </el-dropdown-item>
                <el-dropdown-item command="delete" class="!text-[var(--el-color-danger)]">
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh()"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <KnowledgeForm ref="formRef" @success="handleRefresh()" />
</template>
