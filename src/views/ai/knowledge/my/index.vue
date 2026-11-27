<template>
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="openForm('create')">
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
          <dict-tag
            :type="DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE"
            :value="scope.row.retrievalMode"
          />
        </template>
      </el-table-column>
      <el-table-column label="全文索引" align="center" width="100">
        <template #default="scope">
          <dict-tag
            v-if="scope.row.retrievalMode !== KnowledgeRetrievalModeEnum.VECTOR"
            :type="DICT_TYPE.AI_KNOWLEDGE_SEARCH_INDEX_STATUS"
            :value="scope.row.searchIndexStatus"
          />
          <span v-else>未使用</span>
        </template>
      </el-table-column>
      <el-table-column label="文档数" align="center" prop="documentCount" width="80" />
      <!-- TODO @AI：要不只展示数量？没必要搞这么复杂；前后端都改下噢； -->
      <el-table-column label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <el-tag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.agentNames.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <!-- TODO @AI：宽度调大点； -->
      <el-table-column label="向量模型" align="center" prop="embeddingModelName" min-width="160" />
      <el-table-column label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="260px" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openForm('update', scope.row.id)">编辑</el-button>
          <el-button link type="primary" @click="handleDocument(scope.row)">文档</el-button>
          <el-button link type="primary" @click="handleRetrieval(scope.row.id)">召回测试</el-button>
          <!-- TODO @AI：更多的位置有偏移。 -->
          <el-dropdown @command="(command: string) => handleCommand(command, scope.row)">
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
      @pagination="getList()"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <KnowledgeForm ref="formRef" @success="getList()" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { KnowledgeApi, KnowledgeVO } from '@/api/ai/knowledge'
import KnowledgeForm from '../components/KnowledgeForm.vue'
import { KnowledgeRetrievalModeEnum, KnowledgeSearchIndexStatusEnum } from '../constants'

/** AI 知识库配置：个人列表；公开知识库在独立的「知识库市场」浏览 */
defineOptions({ name: 'AiKnowledgeConfig' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const list = ref<KnowledgeVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表；silent 为 true 时不显示加载遮罩（重建状态轮询） */
const getList = async (silent = false) => {
  if (!silent) {
    loading.value = true
  }
  try {
    const data = await KnowledgeApi.getKnowledgeMyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
    scheduleIndexPolling()
  }
}

/** 有全文索引重建中的库时，每 3 秒静默刷新一次状态，直到全部结束 */
let indexPollingTimer: ReturnType<typeof setTimeout> | undefined
const scheduleIndexPolling = () => {
  clearTimeout(indexPollingTimer)
  indexPollingTimer = undefined
  if (list.value.some((row) => row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING)) {
    indexPollingTimer = setTimeout(() => getList(true), 3000)
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 文档管理：本人始终可新增、编辑、删除文档与分段 */
const handleDocument = (row: KnowledgeVO) => {
  router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: row.id } })
}

/** 跳转到文档召回测试页面 */
const handleRetrieval = (id: number) => {
  router.push({ name: 'AiKnowledgeRetrieval', query: { knowledgeId: id } })
}

/** 更多菜单操作 */
const handleCommand = async (command: string, row: KnowledgeVO) => {
  if (command === 'delete') {
    await handleDelete(row)
  } else if (command === 'rebuild') {
    // TODO @AI：抽成 handle 方法？这样和 handleDelete 更一致？
    try {
      await message.confirm(
        `确认重建知识库【${row.name}】的全文索引吗？后台重建期间原有索引继续可检索。`
      )
      await KnowledgeApi.rebuildKnowledgeIndex(row.id!)
      message.success('已开始后台重建，可在列表查看状态')
      await getList()
    } catch {}
  }
}

/** 删除按钮操作 */
const handleDelete = async (row: KnowledgeVO) => {
  try {
    const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
    await message.delConfirm(`${agentTip}是否确认删除该知识库？`)
    await KnowledgeApi.deleteKnowledgeMy(row.id!)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 初始化 **/ // TODO @AI：检查下，是不是有不少这样注释偏移的？
/** 打开知识库市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
const openMarket = () => {
  router.push({ name: 'AiKnowledgeMarket' })
}

onMounted(() => {
  getList()
})

onBeforeUnmount(() => {
  clearTimeout(indexPollingTimer)
})
</script>
