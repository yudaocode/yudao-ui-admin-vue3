<!-- 文档标签页 -->
<script lang="ts" setup>
import type { PmsKnowledgeDocumentRespVO } from '@/api/pms/kb/content/document'
import type {
  PmsKnowledgeDocumentLabelPageReqVO,
  PmsKnowledgeDocumentLabelRespVO
} from '@/api/pms/kb/content/document/label'

import {
  getKnowledgeDocumentLabelList,
  getKnowledgeDocumentPageByLabel
} from '@/api/pms/kb/content/document/label'
import { dateTimeColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'

import KnowledgeLabelManageDialog from './modules/manage.vue'

defineOptions({ name: 'PmsKnowledgeDocumentLabel' })

const router = useRouter()
const route = useRoute()

const labelLoading = ref(true)
const loading = ref(false)
const labelList = ref<PmsKnowledgeDocumentLabelRespVO[]>([])
const labelKeyword = ref('')
const selectedLabelId = ref<number | undefined>(
  route.query.labelId ? parseId(route.query.labelId) : undefined
)
const documentList = ref<PmsKnowledgeDocumentRespVO[]>([])
const total = ref(0)
const queryParams = reactive({ pageNo: 1, pageSize: 10 })
const labelManageRef = ref<InstanceType<typeof KnowledgeLabelManageDialog>>()

const filteredLabelList = computed(() =>
  labelList.value.filter((label) => label.name.includes(labelKeyword.value.trim()))
)
const selectedLabel = computed(() =>
  labelList.value.find((label) => label.id === selectedLabelId.value)
)

/** 加载标签列表 */
async function getLabelList() {
  labelLoading.value = true
  try {
    labelList.value = await getKnowledgeDocumentLabelList()
    if (!labelList.value.some((label) => label.id === selectedLabelId.value)) {
      selectedLabelId.value = labelList.value[0]?.id
      queryParams.pageNo = 1
    }
    await getDocumentList()
  } finally {
    labelLoading.value = false
  }
}

/** 加载文档列表 */
async function getDocumentList() {
  if (!selectedLabelId.value) {
    documentList.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const params: PmsKnowledgeDocumentLabelPageReqVO = {
      ...queryParams,
      labelId: selectedLabelId.value
    }
    const data = await getKnowledgeDocumentPageByLabel(params)
    documentList.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 选择标签 */
function handleSelectLabel(labelId: number) {
  selectedLabelId.value = labelId
  queryParams.pageNo = 1
  router.replace({ query: { labelId: String(labelId) } })
  getDocumentList()
}

/** 清除标签筛选，保留标签管理页但不强制选中首个标签 */
function clearSelectedLabel() {
  selectedLabelId.value = undefined
  queryParams.pageNo = 1
  documentList.value = []
  total.value = 0
  router.replace({ query: {} })
}

/** 查看文档详情 */
function handleDetail(document: PmsKnowledgeDocumentRespVO) {
  router.push({
    name: 'PmsKnowledgeDocumentDetail',
    params: { libraryId: document.libraryId, documentId: document.id }
  })
}

watch(
  () => route.query.labelId,
  (labelId) => {
    selectedLabelId.value = labelId ? parseId(labelId) : undefined
    getDocumentList()
  }
)

/** 初始化 */
onMounted(getLabelList)
</script>

<template>
  <DocAlert title="【PMS】文档与协作" url="https://doc.iocoder.cn/pms/kb/document/" />

  <ElRow :gutter="20">
    <!-- 左侧标签列表 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <div class="mb-12px flex items-center justify-between">
          <span class="font-600">文档标签</span>
          <ElButton
            v-hasPermi="['pms:kb:library:update']"
            link
            type="primary"
            @click="labelManageRef?.open()"
          >
            管理
          </ElButton>
        </div>
        <ElInput
          v-model="labelKeyword"
          class="mb-12px"
          clearable
          placeholder="请输入标签名称"
          prefix-icon="ep:search"
        />
        <div v-loading="labelLoading" class="min-h-120px">
          <ElScrollbar v-if="filteredLabelList.length" max-height="calc(100vh - 300px)">
            <div class="flex flex-col gap-6px">
              <ElButton
                v-for="label in filteredLabelList"
                :key="label.id"
                :plain="selectedLabelId !== label.id"
                :type="selectedLabelId === label.id ? 'primary' : 'default'"
                class="!ml-0 !justify-start"
                @click="handleSelectLabel(label.id)"
              >
                <span
                  class="mr-8px h-10px w-10px shrink-0 rounded-full"
                  :style="{ backgroundColor: label.color }"
                ></span>
                <span class="truncate">{{ label.name }}</span>
              </ElButton>
            </div>
          </ElScrollbar>
          <ElEmpty v-else :image-size="70" description="暂无标签" />
        </div>
      </ContentWrap>
    </ElCol>

    <!-- 右侧文档列表 -->
    <ElCol :span="20" :xs="24">
      <ContentWrap>
        <div v-if="selectedLabel" class="mb-16px flex items-center justify-between gap-12px">
          <div class="text-16px font-600"> 当前标签：{{ selectedLabel.name }}（{{ total }}） </div>
          <ElButton link type="primary" @click="clearSelectedLabel"> 清除筛选 </ElButton>
        </div>
        <ElTable
          v-if="selectedLabel"
          v-loading="loading"
          :data="documentList"
          :show-overflow-tooltip="true"
        >
          <ElTableColumn label="文档标题" min-width="240">
            <template #default="scope">
              <ElLink type="primary" @click="handleDetail(scope.row)">
                {{ scope.row.title }}
              </ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn label="知识库" min-width="180" prop="libraryName" />
          <ElTableColumn label="创建人" prop="creatorUserName" width="130" />
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="更新时间"
            prop="updateTime"
            width="180"
          />
        </ElTable>
        <ElEmpty v-else description="暂无可用标签" />
        <Pagination
          v-if="selectedLabel"
          v-model:limit="queryParams.pageSize"
          v-model:page="queryParams.pageNo"
          :total="total"
          @pagination="getDocumentList"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 标签管理 -->
  <KnowledgeLabelManageDialog ref="labelManageRef" @success="getLabelList" />
</template>
