<!-- 最近浏览列表页 -->
<script lang="ts" setup>
import type { PmsKnowledgeInteractionItemRespVO } from '@/api/pms/kb/interaction/types'
import type { PmsKnowledgeRecentListRespVO } from '@/api/pms/kb/interaction/view-record'

import { getKnowledgeRecentViewRecordList } from '@/api/pms/kb/interaction/view-record'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import { DICT_TYPE } from '@/utils/constants'
import { getKnowledgeObjectIcon } from '@/views/pms/kb/utils'

defineOptions({ name: 'PmsKnowledgeRecent' })

const router = useRouter()

const loading = ref(false)
const activeTab = ref<keyof PmsKnowledgeRecentListRespVO>('todayItems') // 当前时间分组
const recent = reactive<PmsKnowledgeRecentListRespVO>({
  todayItems: [],
  yesterdayItems: [],
  recent30DayItems: []
})
const activeItems = computed(() => recent[activeTab.value]) // 当前时间分组的访问记录

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    Object.assign(recent, await getKnowledgeRecentViewRecordList())
  } finally {
    loading.value = false
  }
}

/** 打开内容详情 */
function openItem(item: PmsKnowledgeInteractionItemRespVO) {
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【PMS】文档与协作" url="https://doc.iocoder.cn/pms/kb/document/" />

  <ContentWrap>
    <!-- 时间分组 -->
    <ElTabs v-model="activeTab">
      <ElTabPane label="今天" name="todayItems" />
      <ElTabPane label="昨天" name="yesterdayItems" />
      <ElTabPane label="最近 30 天" name="recent30DayItems" />
    </ElTabs>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="activeItems" :show-overflow-tooltip="true">
      <ElTableColumn label="名称" min-width="260">
        <template #default="scope">
          <ElLink type="primary" @click="openItem(scope.row)">
            <Icon class="mr-6px" :icon="getKnowledgeObjectIcon(scope.row.type)" />
            {{ scope.row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" width="100">
        <template #default="scope">
          {{ getDictLabel(DICT_TYPE.PMS_KNOWLEDGE_OBJECT_TYPE, scope.row.type) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="所属知识库" min-width="180" prop="libraryName" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="浏览时间"
        prop="createTime"
        width="180"
      />
    </ElTable>
  </ContentWrap>
</template>
