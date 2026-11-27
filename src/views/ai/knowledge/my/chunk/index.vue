<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="所属文档">
        <el-tag type="info">{{ documentName || `文档#${queryParams.documentId}` }}</el-tag>
      </el-form-item>
      <el-form-item label="分段内容" prop="content">
        <el-input
          v-model="queryParams.content"
          placeholder="请输入分段内容关键字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-160px">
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
          <Icon icon="ep:plus" class="mr-5px" /> 新增分段
        </el-button>
        <el-button @click="handleBack"><Icon icon="ep:back" class="mr-5px" /> 返回文档</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      :row-class-name="getRowClassName"
    >
      <el-table-column label="序号" align="center" width="80">
        <template #default="scope">
          {{ (queryParams.pageNo - 1) * queryParams.pageSize + scope.$index + 1 }}
        </template>
      </el-table-column>
      <el-table-column label="来源" align="center" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="scope.row.source" />
        </template>
      </el-table-column>
      <el-table-column label="分段内容" prop="content" min-width="320" />
      <el-table-column label="Tokens" align="center" prop="tokens" width="90" />
      <el-table-column label="召回次数" align="center" prop="retrievalCount" width="90" />
      <el-table-column label="启用" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="right" width="180" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openForm('view', scope.row.id)">查看</el-button>
          <el-button
            link
            type="primary"
            :disabled="scope.row.source === KnowledgeChunkSourceEnum.IMAGE"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 查看／新增／编辑弹窗 -->
  <KnowledgeChunkForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { KnowledgeChunkApi, KnowledgeChunkVO } from '@/api/ai/knowledge/chunk'
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
import KnowledgeChunkForm from './KnowledgeChunkForm.vue'
import { CommonStatusEnum } from '@/utils/constants'
import { KnowledgeChunkSourceEnum } from '../../constants'

/** AI 知识库分段：从文档行进入，可按 chunkId 定位并高亮 */
defineOptions({ name: 'AiKnowledgeChunk' })

const message = useMessage() // 消息弹窗
const router = useRouter() // 路由
const route = useRoute() // 路由
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<KnowledgeChunkVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const documentName = ref('') // 所属文档名称
const knowledgeId = ref<number>() // 所属知识库编号，用于返回
const highlightChunkId = ref<number>() // 需要高亮的分段
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  documentId: undefined as number | undefined,
  content: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await KnowledgeChunkApi.getKnowledgeChunkPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 按 chunkId 定位：分页接口不支持直接定位，按分段序号估算页码并向前后翻页校正 */
// TODO @AI：有必要么？后端搞个 chunkId 检索，会不会更合理噢？！
const locateChunk = async (chunkId: number) => {
  try {
    const chunk = await KnowledgeChunkApi.getKnowledgeChunk(chunkId)
    if (chunk.sort !== undefined && chunk.sort !== null) {
      queryParams.pageNo = Math.max(1, Math.ceil(Math.max(chunk.sort, 1) / queryParams.pageSize))
    }
    for (let i = 0; i < 6; i++) {
      await getList()
      if (list.value.some((item) => item.id === chunkId) || !list.value.length) return
      const first = list.value[0].sort ?? 0
      const last = list.value[list.value.length - 1].sort ?? 0
      if (chunk.sort === undefined || chunk.sort === null) return
      if (chunk.sort > last && queryParams.pageNo * queryParams.pageSize < total.value) {
        queryParams.pageNo++
      } else if (chunk.sort < first && queryParams.pageNo > 1) {
        queryParams.pageNo--
      } else {
        return
      }
    }
  } catch {
    await getList()
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  highlightChunkId.value = undefined
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 命中分段高亮 */
// TODO @AI：这个也是；
const getRowClassName = ({ row }: { row: KnowledgeChunkVO }) =>
  highlightChunkId.value && row.id === highlightChunkId.value ? 'is-highlight-row' : ''

/** 查看/添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id, queryParams.documentId, documentName.value)
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await KnowledgeChunkApi.deleteKnowledgeChunk(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 修改状态操作 */
const handleStatusChange = async (row: KnowledgeChunkVO) => {
  try {
    const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
    await message.confirm('确认要"' + text + '"该分段吗?停用的分段不参与召回。')
    await KnowledgeChunkApi.updateKnowledgeChunkStatus({ id: row.id, status: row.status })
    message.success(t('common.updateSuccess'))
    await getList()
  } catch {
    // 取消后，进行恢复按钮
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 返回文档列表 */
const handleBack = () => {
  router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: knowledgeId.value } })
}

/** 初始化 **/
onMounted(async () => {
  // 如果文档 ID 不存在，显示错误提示并返回
  if (!route.query.documentId) {
    message.error('文档 ID 不存在，无法查看分段列表')
    await router.push({ name: 'AiKnowledgeDocument' })
    return
  }
  // TODO @AI：方法注释下？
  queryParams.documentId = Number(route.query.documentId)
  const chunkId = route.query.chunkId ? Number(route.query.chunkId) : undefined
  try {
    const document = await KnowledgeDocumentApi.getKnowledgeDocument(queryParams.documentId)
    documentName.value = document.name
    knowledgeId.value = document.knowledgeId
  } catch {}
  if (chunkId) {
    highlightChunkId.value = chunkId
    await locateChunk(chunkId)
  } else {
    await getList()
  }
})
</script>

<style scoped>
:deep(.is-highlight-row > td) {
  background-color: var(--el-color-warning-light-9) !important;
}
</style>
