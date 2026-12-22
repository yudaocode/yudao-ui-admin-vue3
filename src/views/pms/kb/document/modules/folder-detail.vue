<script lang="ts" setup>
import type { PmsKnowledgeFolderRespVO } from '@/api/pms/kb/content/folder'

import type { KnowledgeTreeNode } from '../types'

import { deleteKnowledgeFolder } from '@/api/pms/kb/content/folder'
import { formatDateTime } from '@/utils/date'
import { PmsKnowledgeContentLevel } from '@/utils/constants'
import { canDeleteKnowledgeContent, canEditKnowledgeContent } from '@/views/pms/kb/utils'

import { getKnowledgeTreeNodeIcon, getKnowledgeTreeNodeTypeName } from '../types'

defineOptions({ name: 'PmsKnowledgeFolderDetail' })
const props = defineProps<{
  folder: PmsKnowledgeFolderRespVO
  children: KnowledgeTreeNode[]
}>()
const emit = defineEmits<{
  collect: []
  permission: []
  update: []
  move: []
  delete: []
  'node-click': [node: KnowledgeTreeNode]
}>()

const message = useMessage()
const { t } = useI18n()

const canManage = computed(() => props.folder.currentUserLevel === PmsKnowledgeContentLevel.MANAGE) // 是否可管理文件夹协作权限

/** 处理更多操作 */
async function handleMoreCommand(command: string) {
  if (command === 'delete') {
    await handleDelete()
    return
  }
  if (command === 'update') {
    emit('update')
  } else if (command === 'move') {
    emit('move')
  }
}

/** 删除文件夹 */
async function handleDelete() {
  try {
    await message.delConfirm(`确认删除文件夹“${props.folder.title}”及其全部内容吗？`)
  } catch {
    return
  }
  // 发起删除
  await deleteKnowledgeFolder(props.folder.id)
  message.success(t('common.delSuccess'))
  // 通知父组件刷新目录树
  emit('delete')
}
</script>

<template>
  <!-- 文件夹信息与快捷操作 -->
  <div
    class="mb-8px flex items-center justify-between gap-24px border-b border-[var(--el-border-color-lighter)] pb-24px pt-8px max-[900px]:flex-col max-[900px]:items-start"
  >
    <div>
      <div class="flex items-center gap-8px text-24px font-600">
        <Icon icon="ep:folder" />{{ folder.title }}
      </div>
      <div class="mt-8px text-13px text-[var(--el-text-color-secondary)]">
        创建于 {{ formatDateTime(folder.createTime) }} · 子文件夹
        {{ folder.childFolderCount ?? 0 }} 个 · 文档 {{ folder.documentCount ?? 0 }} 篇
      </div>
    </div>
    <div class="flex shrink-0 flex-wrap items-center gap-8px">
      <ElButton
        v-if="canManage"
        v-hasPermi="['pms:kb:library:update']"
        class="!ml-0"
        size="small"
        @click="emit('permission')"
      >
        <Icon icon="ep:user" />协作
      </ElButton>
      <ElButton class="!ml-0" size="small" @click="emit('collect')">
        <Icon :icon="folder.favoriteStatus ? 'ep:star-filled' : 'ep:star'" />
        {{ folder.favoriteStatus ? '已关注' : '关注' }}
      </ElButton>
      <ElDropdown
        v-if="canEditKnowledgeContent(folder.currentUserLevel)"
        @command="handleMoreCommand"
      >
        <ElButton class="!ml-0" size="small"><Icon icon="ep:more-filled" /></ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem v-hasPermi="['pms:kb:library:update']" command="update">
              重命名
            </ElDropdownItem>
            <ElDropdownItem v-if="canManage" v-hasPermi="['pms:kb:library:update']" command="move">
              移动
            </ElDropdownItem>
            <ElDropdownItem
              v-if="canDeleteKnowledgeContent(folder.currentUserLevel)"
              v-hasPermi="['pms:kb:library:delete']"
              command="delete"
              divided
            >
              删除
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </div>
  </div>

  <!-- 文件夹直属内容 -->
  <div class="mb-8px text-16px font-600">文件夹内容</div>
  <ElTable
    v-if="children.length"
    :data="children"
    :show-header="false"
    class="knowledge-content-table"
    @row-click="emit('node-click', $event)"
  >
    <ElTableColumn min-width="240">
      <template #default="scope">
        <div class="flex cursor-pointer items-center gap-8px">
          <Icon :icon="getKnowledgeTreeNodeIcon(scope.row)" />
          <span>{{ scope.row.label }}</span>
        </div>
      </template>
    </ElTableColumn>
    <ElTableColumn align="right" width="100">
      <template #default="scope">
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          {{ getKnowledgeTreeNodeTypeName(scope.row) }}
        </span>
      </template>
    </ElTableColumn>
  </ElTable>
  <ElEmpty v-else description="该文件夹暂无内容" />
</template>

<style lang="scss" scoped>
:deep(.knowledge-content-table .el-table__row) {
  height: 48px;
  font-size: 14px;
  cursor: pointer;
}
</style>
