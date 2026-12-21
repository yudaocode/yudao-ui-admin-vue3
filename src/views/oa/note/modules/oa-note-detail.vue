<script setup lang="ts">
import type { OaNoteRespVO } from '@/api/oa/note'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getNote } from '@/api/oa/note'

defineOptions({ name: 'OaNoteDetail' })

const dialogVisible = ref(false) // 弹窗是否显示
const loading = ref(false) // 详情加载中
const note = ref<OaNoteRespVO>() // 笔记详情

/** 打开笔记详情 */
async function open(id: number) {
  dialogVisible.value = true
  note.value = undefined
  loading.value = true
  try {
    // 查询详情，由后端校验当前用户是否有权访问
    note.value = await getNote(id)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 笔记详情 -->
  <Dialog v-model="dialogVisible" title="笔记详情" width="800px" :loading="loading">
    <ElDescriptions v-if="note" :column="1" border class="note-detail">
      <ElDescriptionsItem label="笔记标题">{{ note.title }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建人">{{ note.creatorUserName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(note.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="笔记目录">{{ note.categoryName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="笔记类型">
        <dict-tag :type="DICT_TYPE.OA_NOTE_TYPE" :value="note.type" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="优先级">
        <dict-tag :type="DICT_TYPE.OA_PRIORITY" :value="note.priority" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="共享给">
        {{ note.receiverUserNames?.join('、') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="笔记内容">
        <div v-dompurify-html="note.content || ''" class="min-h-120px"></div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="附件">
        <ElLink
          v-for="(url, index) in note.fileUrls"
          :key="url"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          type="primary"
          class="mr-10px"
        >
          附件 {{ index + 1 }}
        </ElLink>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>

<style scoped lang="scss">
.note-detail {
  :deep(.el-descriptions__table) {
    table-layout: fixed;
  }

  :deep(.el-descriptions__label) {
    width: 100px;
    white-space: nowrap;
  }

  :deep(.el-descriptions__content) {
    overflow-wrap: anywhere;
  }
}
</style>
