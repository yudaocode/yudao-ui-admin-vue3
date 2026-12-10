<script lang="ts" setup>
import type {
  PmsKnowledgeRecycleDetailRespVO,
  PmsKnowledgeRecycleRespVO
} from '@/api/pms/kb/recycle'

import {
  getKnowledgeContentRecycleDetail,
  getKnowledgeContentRecycleList,
  permanentDeleteKnowledgeRecycle,
  restoreKnowledgeRecycle
} from '@/api/pms/kb/recycle'
import { DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { PmsKnowledgeObjectType } from '@/views/pms/kb/utils/constants'
import { formatKnowledgeFileSize } from '@/views/pms/kb/utils/format'

import KnowledgeRecycleDetail from './recycle-detail.vue'

defineOptions({ name: 'PmsKnowledgeRecyclePanel' })
const props = defineProps<{
  libraryId: number
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const loading = ref(false)
const list = ref<PmsKnowledgeRecycleRespVO[]>([])
const activeType = ref<number>(PmsKnowledgeObjectType.DOCUMENT)
const filteredList = computed(() => list.value.filter((record) => record.type === activeType.value)) // 当前类型的回收站记录
const detail = ref<PmsKnowledgeRecycleDetailRespVO>()

/** 统计指定类型的回收站记录数 */
function countByType(type: number) {
  return list.value.filter((record) => record.type === type).length
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getKnowledgeContentRecycleList(props.libraryId)
  } finally {
    loading.value = false
  }
}

/** 恢复回收站记录 */
async function handleRestore(record: PmsKnowledgeRecycleRespVO) {
  try {
    await message.confirm(`确认恢复“${record.name}”吗？`)
    // 发起恢复
    await restoreKnowledgeRecycle(record.id)
    message.success('恢复成功')
    // 刷新列表和知识库内容
    await handleRefresh()
    emit('success')
  } catch {}
}

/** 查看本次删除对象的级联内容 */
async function handleDetail(record: PmsKnowledgeRecycleRespVO) {
  try {
    detail.value = await getKnowledgeContentRecycleDetail(record.id)
  } catch {}
}

/** 彻底删除回收站记录 */
async function handlePermanentDelete(record: PmsKnowledgeRecycleRespVO) {
  try {
    await message.delConfirm(`彻底删除后不可恢复，确认删除“${record.name}”吗？`)
    // 发起删除
    await permanentDeleteKnowledgeRecycle(record.id)
    message.success('彻底删除成功')
    // 刷新列表和知识库内容
    await handleRefresh()
    emit('success')
  } catch {}
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <div>
    <!-- 回收站详情 -->
    <KnowledgeRecycleDetail
      v-if="detail"
      :detail="detail"
      @back="detail = undefined"
      @permanent-delete="handlePermanentDelete"
      @restore="handleRestore"
    />

    <!-- 回收站列表 -->
    <template v-else>
      <div class="flex items-center justify-between">
        <span class="text-20px font-600">最近删除</span>
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          内容最多保留 30 天，之后将被永久删除
        </span>
      </div>
      <!-- 类型筛选 -->
      <el-tabs v-model="activeType" class="mt-12px">
        <el-tab-pane
          :label="`文档 (${countByType(PmsKnowledgeObjectType.DOCUMENT)})`"
          :name="PmsKnowledgeObjectType.DOCUMENT"
        />
        <el-tab-pane
          :label="`文件夹 (${countByType(PmsKnowledgeObjectType.FOLDER)})`"
          :name="PmsKnowledgeObjectType.FOLDER"
        />
        <el-tab-pane
          :label="`文件 (${countByType(PmsKnowledgeObjectType.FILE)})`"
          :name="PmsKnowledgeObjectType.FILE"
        />
      </el-tabs>
      <!-- 列表 -->
      <el-table v-loading="loading" :data="filteredList" :show-overflow-tooltip="true">
        <el-table-column label="名称" min-width="240">
          <template #default="scope">
            <el-button link type="primary" @click="handleDetail(scope.row)">
              {{ scope.row.name }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column align="center" label="类型" width="100">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PMS_KNOWLEDGE_OBJECT_TYPE" :value="scope.row.type" />
          </template>
        </el-table-column>
        <el-table-column label="删除人" prop="deleteUserName" width="130" />
        <el-table-column
          v-if="activeType === PmsKnowledgeObjectType.FILE"
          label="大小"
          prop="fileSize"
          width="120"
        >
          <template #default="scope">
            {{ scope.row.fileSize == null ? '-' : formatKnowledgeFileSize(scope.row.fileSize) }}
          </template>
        </el-table-column>
        <el-table-column
          :formatter="dateFormatter"
          label="删除时间"
          prop="deleteTime"
          width="180"
        />
        <el-table-column align="center" fixed="right" label="操作" width="150">
          <template #default="scope">
            <el-button link type="primary" @click="handleRestore(scope.row)">恢复</el-button>
            <el-button link type="danger" @click="handlePermanentDelete(scope.row)">
              彻底删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </template>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-tabs__item),
:deep(.el-table) {
  font-size: 14px;
}
</style>
