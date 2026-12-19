<!-- 知识库文档列表页 -->
<script setup lang="ts">
import type { AiKnowledgeDocumentRespVO } from '@/api/ai/knowledge/document'
import type { FormInstance, TableInstance } from 'element-plus'

import { useRoute, useRouter } from 'vue-router'

import { dateTimeColumnFormatter, formatMsDuration } from '@/utils/date'
import {
  deleteKnowledgeDocument,
  deleteKnowledgeDocumentList,
  getKnowledgeDocumentPage,
  rechunkKnowledgeDocument,
  reprocessKnowledgeDocumentList
} from '@/api/ai/knowledge/document'
import {
  DICT_TYPE,
  KnowledgeChunkStrategyEnum,
  KnowledgeDocumentProcessStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatFileSize } from '@/utils/file'
import { openSafeUrl } from '@/utils/url'
import { isKnowledgeDocumentProcessing, isKnowledgeDocumentUnfinished } from '@/views/ai/utils'

import KnowledgeDocumentPreview from './modules/preview.vue'
import KnowledgeDocumentImages from './modules/images.vue'

defineOptions({ name: 'KnowledgeDocument' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const list = ref<AiKnowledgeDocumentRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  processStatus: undefined,
  knowledgeId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const selectedIds = ref<number[]>([])
const previewRef = ref<InstanceType<typeof KnowledgeDocumentPreview>>()
const imagesRef = ref<InstanceType<typeof KnowledgeDocumentImages>>()
let pollingTimer: ReturnType<typeof setTimeout> | undefined

/** 查询列表；存在处理中的文档时 5 秒后自动刷新 */
async function handleRefresh(silent = false) {
  if (!silent) {
    loading.value = true
  }
  try {
    // 知识库编号在初始化时从路由读取，缺失时不会查询列表
    const data = await getKnowledgeDocumentPage({
      ...queryParams,
      knowledgeId: queryParams.knowledgeId!
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
  clearTimeout(pollingTimer)
  if (list.value.some(isKnowledgeDocumentUnfinished)) {
    pollingTimer = setTimeout(() => handleRefresh(true), 5000)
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

/** 删除按钮操作 */
async function handleDelete(row: AiKnowledgeDocumentRespVO) {
  try {
    await message.delConfirm(
      `删除文档【${row.name}】会一并移除其分段、索引和已提取图片，是否确认？`
    )
    await deleteKnowledgeDocument(row.id)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 跳转到导入文档页面 */
function handleCreate() {
  router.push({
    name: 'AiKnowledgeDocumentCreate',
    query: { knowledgeId: queryParams.knowledgeId }
  })
}

/** 跳转到单文档分段设置页面 */
function handleUpdate(id: number) {
  router.push({
    name: 'AiKnowledgeDocumentUpdate',
    query: { id, knowledgeId: queryParams.knowledgeId }
  })
}

/** 返回知识库列表 */
function handleBack() {
  router.push({ name: 'AiKnowledgeConfig' })
}

/** 跳转到知识库分段页面 */
function handleChunk(id: number) {
  router.push({ name: 'AiKnowledgeChunk', query: { documentId: id } })
}

/** 预览、图片 */
function openImages(row: AiKnowledgeDocumentRespVO) {
  imagesRef.value?.open(row)
}

/** 更多菜单 */
function handleCommand(command: string, row: AiKnowledgeDocumentRespVO) {
  switch (command) {
    case 'preview':
      previewRef.value?.open(row.id)
      break
    case 'download':
      openSafeUrl(row.url)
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
async function handleReparse(row: AiKnowledgeDocumentRespVO) {
  try {
    const tip = row.processErrorMessage ? `上次失败原因：${row.processErrorMessage}。` : ''
    await message.confirm(
      `${tip}将按知识库当前的解析设置重新读取原文，分段规则不变；分段、索引和已提取图片按新结果更新。确认重新解析【${row.name}】吗？`
    )
    await reprocessKnowledgeDocumentList([row.id])
    message.success('已开始重新解析')
    await handleRefresh()
  } catch {}
}

/** 重新分段 */
async function handleRechunk(row: AiKnowledgeDocumentRespVO) {
  try {
    const smartTip =
      row.chunkStrategy === KnowledgeChunkStrategyEnum.SMART
        ? '智能分段会重新调用分段模型（会产生模型费用）。'
        : ''
    await message.confirm(
      `将按该文档保存的分段规则、Token 上限和分段重叠重建正文分段，原件与图片仍可预览。${smartTip}确认重新分段【${row.name}】吗？`
    )
    await rechunkKnowledgeDocument(row.id)
    message.success('已开始重新分段')
    await handleRefresh()
  } catch {}
}

/** 批量重新处理：处理中的文档由后端自动跳过 */
async function handleBatchReprocess() {
  try {
    await message.confirm(
      `确认重新处理选中的 ${selectedIds.value.length} 份文档吗？处理中的文档将自动跳过。`
    )
    await reprocessKnowledgeDocumentList(selectedIds.value)
    message.success('已开始重新处理')
    await handleRefresh()
  } catch {}
}

/** 记录勾选的文档编号 */
function handleSelectionChange(rows: AiKnowledgeDocumentRespVO[]) {
  selectedIds.value = rows.map((row) => row.id)
}

/** 批量删除知识库文档 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm(
      `将删除选中的 ${selectedIds.value.length} 份文档，并一并移除其分段、索引和已提取图片，是否确认？`
    )
    await deleteKnowledgeDocumentList(selectedIds.value)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  // 如果知识库 ID 不存在，显示错误提示并关闭页面
  if (!route.query.knowledgeId) {
    message.error('知识库 ID 不存在，无法查看文档列表')
    router.push({ name: 'AiKnowledgeConfig' })
    return
  }
  queryParams.knowledgeId = route.query.knowledgeId as any
  handleRefresh()
})

/** 卸载 */
onBeforeUnmount(() => {
  clearTimeout(pollingTimer)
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
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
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
      <el-button size="small" type="danger" plain @click="handleDeleteBatch">批量删除</el-button>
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
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_DOCUMENT_SOURCE" :value="scope.row.source" />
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
        </template>
      </el-table-column>
      <el-table-column label="处理状态" align="center" width="150">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" :value="scope.row.processStatus" />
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
        <template #default="scope">{{ formatMsDuration(scope.row.processDuration) }}</template>
      </el-table-column>
      <el-table-column label="失败原因" prop="processErrorMessage" min-width="160">
        <template #default="scope">
          <span
            v-if="scope.row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            class="text-[var(--el-color-danger)]"
          >
            {{ scope.row.processErrorMessage }}
          </span>
        </template>
      </el-table-column>
      <el-table-column
        label="上传时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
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
            :disabled="isKnowledgeDocumentProcessing(scope.row)"
            @click="handleDelete(scope.row)"
          >
            删除
          </el-button>
          <el-dropdown
            class="ml-12px align-middle"
            @command="(command: string) => handleCommand(command, scope.row)"
          >
            <el-button link type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="preview">预览原文</el-dropdown-item>
                <el-dropdown-item command="download">下载文档</el-dropdown-item>
                <el-dropdown-item command="images" :disabled="!scope.row.imageCount">
                  查看图片
                </el-dropdown-item>
                <el-dropdown-item
                  command="reparse"
                  divided
                  :disabled="isKnowledgeDocumentProcessing(scope.row)"
                >
                  重新解析
                </el-dropdown-item>
                <el-dropdown-item
                  command="rechunk"
                  :disabled="isKnowledgeDocumentProcessing(scope.row)"
                >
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
      @pagination="handleRefresh()"
    />
  </ContentWrap>

  <!-- 预览、图片弹窗 -->
  <KnowledgeDocumentPreview ref="previewRef" />
  <KnowledgeDocumentImages ref="imagesRef" />
</template>
