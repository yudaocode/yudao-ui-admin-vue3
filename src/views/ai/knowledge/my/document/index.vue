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
      <el-form-item label="文件名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入文件名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="处理状态" prop="processStatus">
        <el-select
          v-model="queryParams.processStatus"
          placeholder="请选择处理状态"
          clearable
          class="!w-160px"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleCreate">
          <Icon icon="ep:plus" class="mr-5px" /> 导入文档
        </el-button>
        <el-button @click="handleBack"><Icon icon="ep:back" class="mr-5px" /> 返回知识库</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <!-- 批量操作工具条 -->
    <div v-if="selectedIds.length" class="mb-12px flex items-center">
      <span class="mr-12px text-13px">已选 {{ selectedIds.length }} 项</span>
      <el-button size="small" @click="handleBatchReprocess">批量重新处理</el-button>
      <el-button size="small" type="danger" plain @click="handleBatchDelete">批量删除</el-button>
      <el-button size="small" link @click="tableRef?.clearSelection()">取消选择</el-button>
    </div>
    <el-table
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="45" />
      <el-table-column label="文档名称" prop="name" min-width="200" />
      <el-table-column label="来源" align="center" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_DOCUMENT_SOURCE" :value="scope.row.source" />
        </template>
      </el-table-column>
      <el-table-column label="类型" align="center" prop="fileType" width="80" />
      <el-table-column label="大小" align="center" width="90">
        <template #default="scope">{{ formatFileSize(scope.row.fileSize) }}</template>
      </el-table-column>
      <el-table-column label="页数" align="center" prop="pageCount" width="70" />
      <el-table-column label="分段数" align="center" prop="chunkCount" width="80" />
      <el-table-column label="图片" align="center" width="110">
        <template #default="scope">
          <el-button v-if="scope.row.imageCount" link type="primary" @click="openImages(scope.row)">
            查看图片（{{ scope.row.imageCount }}）
          </el-button>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="处理状态" align="center" width="150">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS"
            :value="scope.row.processStatus"
          />
          <el-tooltip
            v-if="scope.row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            :content="scope.row.processErrorMessage || '处理失败'"
            placement="top"
          >
            <Icon icon="ep:warning" class="ml-4px text-[var(--el-color-danger)]" />
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="耗时" align="center" width="90">
        <template #default="scope">{{ formatDuration(scope.row.processDuration) }}</template>
      </el-table-column>
      <el-table-column label="失败原因" prop="processErrorMessage" min-width="160">
        <template #default="scope">
          <span
            v-if="scope.row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            class="text-[var(--el-color-danger)]"
          >
            {{ scope.row.processErrorMessage || '-' }}
          </span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column
        label="上传时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="260px" fixed="right">
        <template #default="scope">
          <el-button
            v-if="scope.row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            link
            type="warning"
            @click="handleReparse(scope.row)"
          >
            重试
          </el-button>
          <el-button link type="primary" @click="handleUpdate(scope.row.id)">编辑</el-button>
          <el-button link type="primary" @click="handleChunk(scope.row.id)">分段</el-button>
          <el-button
            link
            type="danger"
            :disabled="isProcessing(scope.row)"
            @click="handleDelete(scope.row)"
          >
            删除
          </el-button>
          <!-- TODO @AI：更多有点歪了； -->
          <el-dropdown @command="(command: string) => handleCommand(command, scope.row)">
            <el-button link type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="preview">预览原文</el-dropdown-item>
                <el-dropdown-item command="download">下载文档</el-dropdown-item>
                <el-dropdown-item command="images" :disabled="!scope.row.imageCount">
                  查看图片
                </el-dropdown-item>
                <el-dropdown-item command="reparse" divided :disabled="isProcessing(scope.row)">
                  重新解析
                </el-dropdown-item>
                <el-dropdown-item command="rechunk" :disabled="isProcessing(scope.row)">
                  重新分段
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 预览、图片弹窗 -->
  <KnowledgeDocumentPreview ref="previewRef" />
  <KnowledgeDocumentImages ref="imagesRef" />
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import { KnowledgeDocumentApi, KnowledgeDocumentVO } from '@/api/ai/knowledge/document'
import { useRoute, useRouter } from 'vue-router'
import KnowledgeDocumentPreview from './KnowledgeDocumentPreview.vue'
import KnowledgeDocumentImages from './KnowledgeDocumentImages.vue'
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import {
  formatDuration,
  formatFileSize,
  KnowledgeChunkStrategyEnum,
  KnowledgeDocumentProcessStatusEnum
} from '../../constants'

/** AI 知识库文档 列表 */
defineOptions({ name: 'KnowledgeDocument' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const route = useRoute() // 路由
const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const list = ref<KnowledgeDocumentVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  processStatus: undefined,
  knowledgeId: undefined
})
const queryFormRef = ref() // 搜索的表单
const tableRef = ref() // 表格
const selectedIds = ref<number[]>([]) // 选中的文档编号
const previewRef = ref()
const imagesRef = ref()
let pollingTimer: ReturnType<typeof setTimeout> | undefined

/** 处理中的文档不能重新处理、重切、删除 */
// TODO @AI：这个是不是放到 constants 里噢？然后 row 传入或者咋地？
const isProcessing = (row: KnowledgeDocumentVO) =>
  [
    KnowledgeDocumentProcessStatusEnum.PARSING,
    KnowledgeDocumentProcessStatusEnum.PROCESSING
  ].includes(row.processStatus as number)

/** 查询列表；存在处理中的文档时 5 秒后自动刷新 */
const getList = async (silent = false) => {
  if (!silent) {
    loading.value = true
  }
  try {
    const data = await KnowledgeDocumentApi.getKnowledgeDocumentPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
  clearTimeout(pollingTimer)
  // TODO @AI：这个是不是放到 constants 里噢？然后 row 传入或者咋地？
  const processing = list.value.some((item) =>
    [
      KnowledgeDocumentProcessStatusEnum.PENDING,
      KnowledgeDocumentProcessStatusEnum.PARSING,
      KnowledgeDocumentProcessStatusEnum.PROCESSING
    ].includes(item.processStatus as number)
  )
  if (processing) {
    pollingTimer = setTimeout(() => getList(true), 5000)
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

const handleSelectionChange = (rows: KnowledgeDocumentVO[]) => {
  selectedIds.value = rows.map((row) => row.id)
}

/** 跳转到导入文档页面 */
const handleCreate = () => {
  router.push({
    name: 'AiKnowledgeDocumentCreate',
    query: { knowledgeId: queryParams.knowledgeId }
  })
}

/** 跳转到单文档分段设置页面 */
const handleUpdate = (id: number) => {
  router.push({
    name: 'AiKnowledgeDocumentUpdate',
    query: { id, knowledgeId: queryParams.knowledgeId }
  })
}

/** 返回知识库列表 */
const handleBack = () => {
  router.push({ name: 'AiKnowledgeConfig' })
}

/** 跳转到知识库分段页面 */
const handleChunk = (id: number) => {
  router.push({ name: 'AiKnowledgeChunk', query: { documentId: id } })
}

/** 预览、图片 */
const openImages = (row: KnowledgeDocumentVO) => {
  imagesRef.value.open(row)
}

/** 更多菜单 */
const handleCommand = (command: string, row: KnowledgeDocumentVO) => {
  switch (command) {
    case 'preview':
      previewRef.value.open(row.id)
      break
    case 'download':
      window.open(row.url, '_blank')
      break
    case 'images':
      openImages(row)
      break
    case 'reparse':
      handleReparse(row)
      break
    case 'rechunk':
      handleRechunk(row)
      break
  }
}

/** 重新解析 */
const handleReparse = async (row: KnowledgeDocumentVO) => {
  try {
    const tip = row.processErrorMessage ? `上次失败原因：${row.processErrorMessage}。` : ''
    await message.confirm(
      `${tip}将按知识库当前的解析设置重新读取原文，分段规则不变；分段、索引和已提取图片按新结果更新。确认重新解析【${row.name}】吗？`
    )
    await KnowledgeDocumentApi.reprocessKnowledgeDocumentList([row.id])
    message.success('已开始重新解析')
    await getList()
  } catch {}
}

/** 重新分段 */
const handleRechunk = async (row: KnowledgeDocumentVO) => {
  try {
    const smartTip =
      row.chunkStrategy === KnowledgeChunkStrategyEnum.SMART
        ? '智能分段会重新调用分段模型（会产生模型费用）。'
        : ''
    await message.confirm(
      `将按该文档保存的分段规则、Token 上限和分段重叠重建正文分段，原件与图片仍可预览。${smartTip}确认重新分段【${row.name}】吗？`
    )
    await KnowledgeDocumentApi.rechunkKnowledgeDocument(row.id)
    message.success('已开始重新分段')
    await getList()
  } catch {}
}

/** 批量重新处理：处理中的文档由后端自动跳过 */
const handleBatchReprocess = async () => {
  try {
    await message.confirm(
      `确认重新处理选中的 ${selectedIds.value.length} 份文档吗？处理中的文档将自动跳过。`
    )
    await KnowledgeDocumentApi.reprocessKnowledgeDocumentList(selectedIds.value)
    message.success('已开始重新处理')
    await getList()
  } catch {}
}

/** 删除按钮操作 */
const handleDelete = async (row: KnowledgeDocumentVO) => {
  try {
    await message.delConfirm(
      `删除文档【${row.name}】会一并移除其分段、索引和已提取图片，是否确认？`
    )
    await KnowledgeDocumentApi.deleteKnowledgeDocument(row.id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 批量删除 */
const handleBatchDelete = async () => {
  try {
    await message.delConfirm(
      `将删除选中的 ${selectedIds.value.length} 份文档，并一并移除其分段、索引和已提取图片，是否确认？`
    )
    await KnowledgeDocumentApi.deleteKnowledgeDocumentList(selectedIds.value)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  // 如果知识库 ID 不存在，显示错误提示并关闭页面
  if (!route.query.knowledgeId) {
    message.error('知识库 ID 不存在，无法查看文档列表')
    router.push({ name: 'AiKnowledgeConfig' })
    return
  }
  queryParams.knowledgeId = route.query.knowledgeId as any
  getList()
})

onBeforeUnmount(() => {
  clearTimeout(pollingTimer)
})
</script>
