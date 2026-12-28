<!-- 知识库回收站列表页 -->
<script lang="ts" setup>
import type { PmsKnowledgeRecycleRespVO } from '@/api/pms/kb/recycle'

import {
  getKnowledgeLibraryRecycleList,
  permanentDeleteKnowledgeRecycle,
  restoreKnowledgeRecycle
} from '@/api/pms/kb/recycle'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'PmsKnowledgeRecycle' })

const message = useMessage()

const loading = ref(false)
const list = ref<PmsKnowledgeRecycleRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getKnowledgeLibraryRecycleList()
  } finally {
    loading.value = false
  }
}

/** 恢复回收站记录 */
async function handleRestore(record: PmsKnowledgeRecycleRespVO) {
  try {
    await message.confirm(`确认恢复“${record.name}”吗？`)
  } catch {
    return
  }
  // 发起恢复
  await restoreKnowledgeRecycle(record.id)
  message.success('恢复成功')
  // 刷新列表
  await handleRefresh()
}

/** 彻底删除回收站记录 */
async function handlePermanentDelete(record: PmsKnowledgeRecycleRespVO) {
  try {
    await message.delConfirm(`彻底删除后不可恢复，确认删除“${record.name}”吗？`)
  } catch {
    return
  }
  // 发起删除
  await permanentDeleteKnowledgeRecycle(record.id)
  message.success('彻底删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【PMS】文档与协作" url="https://doc.iocoder.cn/pms/kb/document/" />

  <!-- 回收站 -->
  <ContentWrap>
    <ElAlert
      class="mb-12px"
      :closable="false"
      show-icon
      title="恢复时会保留此前单独删除的子项；彻底删除后无法恢复。"
      type="warning"
    />
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <ElTableColumn label="名称" min-width="240" prop="name" />
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PMS_KNOWLEDGE_OBJECT_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="删除人" prop="deleteUserName" width="130" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        label="删除时间"
        prop="deleteTime"
        width="180"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="150">
        <template #default="scope">
          <ElButton link type="primary" @click="handleRestore(scope.row)">恢复</ElButton>
          <ElButton link type="danger" @click="handlePermanentDelete(scope.row)">
            彻底删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>
</template>
