<!-- 知识库关注列表页 -->
<script lang="ts" setup>
import type { PmsKnowledgeFavoritePageReqVO } from '@/api/pms/kb/interaction/favorite'
import type { PmsKnowledgeInteractionItemRespVO } from '@/api/pms/kb/interaction/types'

import {
  deleteKnowledgeFavorite,
  getKnowledgeFavoritePage
} from '@/api/pms/kb/interaction/favorite'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, PmsKnowledgeObjectType } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatFileSize } from '@/utils/file'
import { getKnowledgeObjectIcon } from '@/views/pms/kb/utils'

defineOptions({ name: 'PmsKnowledgeFavorite' })

const message = useMessage()
const router = useRouter()

const loading = ref(false)
const activeType = ref('all')
const list = ref<PmsKnowledgeInteractionItemRespVO[]>([])
const total = ref(0)
const queryParams = reactive<PmsKnowledgeFavoritePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getKnowledgeFavoritePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 切换关注类型 */
function handleTypeChange(name: string | number) {
  queryParams.type = name === 'all' ? undefined : Number(name)
  queryParams.pageNo = 1
  handleRefresh()
}

/** 打开内容详情 */
function openItem(item: PmsKnowledgeInteractionItemRespVO) {
  if (item.type === PmsKnowledgeObjectType.LIBRARY) {
    router.push({ name: 'PmsKnowledgeLibraryDetail', params: { libraryId: item.libraryId } })
    return
  }
  if (item.documentId) {
    router.push({
      name: 'PmsKnowledgeDocumentDetail',
      params: { libraryId: item.libraryId, documentId: item.documentId }
    })
    return
  }
  router.push({
    name: 'PmsKnowledgeFolderDetail',
    params: { libraryId: item.libraryId, folderId: item.folderId }
  })
}

/** 取消关注 */
async function handleCancelFavorite(item: PmsKnowledgeInteractionItemRespVO) {
  try {
    await message.confirm(`确认取消关注“${item.name}”吗？`)
    // 发起取消关注
    await deleteKnowledgeFavorite(item.type, item.entityId)
    message.success('已取消关注')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <DocAlert title="【PMS】文档与协作" url="https://doc.iocoder.cn/pms/kb/document/" />

  <ContentWrap>
    <el-tabs v-model="activeType" @tab-change="handleTypeChange">
      <el-tab-pane label="全部" name="all" />
      <el-tab-pane label="知识库" name="1" />
      <el-tab-pane label="文档" name="3" />
      <el-tab-pane label="文件夹" name="2" />
      <el-tab-pane label="文件" name="4" />
    </el-tabs>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <el-table-column label="名称" min-width="260">
        <template #default="scope">
          <el-link type="primary" @click="openItem(scope.row)">
            <Icon class="mr-6px" :icon="getKnowledgeObjectIcon(scope.row.type)" />
            {{ scope.row.name }}
          </el-link>
          <div v-if="scope.row.description" class="text-12px text-[var(--el-text-color-secondary)]">
            {{ scope.row.description }}
          </div>
          <div
            v-if="scope.row.fileType || scope.row.fileSize != null"
            class="text-12px text-[var(--el-text-color-secondary)]"
          >
            <span v-if="scope.row.fileType">{{ scope.row.fileType.toUpperCase() }}</span>
            <span v-if="scope.row.fileType && scope.row.fileSize != null"> · </span>
            <span v-if="scope.row.fileSize != null">
              {{ formatFileSize(scope.row.fileSize) }}
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="scope">
          {{ getDictLabel(DICT_TYPE.PMS_KNOWLEDGE_OBJECT_TYPE, scope.row.type) }}
        </template>
      </el-table-column>
      <el-table-column label="所属知识库" min-width="180" prop="libraryName" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="内容更新时间"
        prop="targetUpdateTime"
        width="180"
      />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="关注时间"
        prop="createTime"
        width="180"
      />
      <el-table-column align="center" fixed="right" label="是否关注" width="100">
        <template #default="scope">
          <el-switch :model-value="true" @change="handleCancelFavorite(scope.row)" />
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
