<script setup lang="ts">
import type { OaNoteCategoryRespVO } from '@/api/oa/note/category'
import { deleteNoteCategory, getNoteCategoryList } from '@/api/oa/note/category'

import OaNoteCategoryForm from './oa-note-category-form.vue'

defineOptions({ name: 'OaNoteCategoryList' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const dialogVisible = ref(false) // 列表弹窗是否展示
const loading = ref(false) // 列表加载中
const list = ref<OaNoteCategoryRespVO[]>([]) // 目录列表
const formRef = ref<InstanceType<typeof OaNoteCategoryForm>>() // 表单 Ref
const emit = defineEmits<{ success: [] }>() // 目录变更通知

/** 打开目录管理 */
function open() {
  dialogVisible.value = true
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getNoteCategoryList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑笔记目录 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 目录保存成功 */
async function handleSuccess() {
  await handleRefresh()
  emit('success')
}

/** 删除笔记目录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm(
      '删除目录会同时删除目录内的笔记，所有共享接收人也将无法查看，是否继续？'
    )
  } catch {
    return
  }
  // 发起删除
  await deleteNoteCategory(id)
  message.success(t('common.delSuccess'))
  // 刷新目录列表并通知父组件
  await handleRefresh()
  emit('success')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 笔记目录列表 -->
  <Dialog v-model="dialogVisible" title="管理笔记目录" width="640px">
    <div class="mb-12px flex justify-end">
      <ElButton type="primary" @click="handleForm()"> <Icon icon="ep:plus" /> 新增目录 </ElButton>
    </div>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="目录名称" prop="name" min-width="180" />
      <ElTableColumn label="排序" prop="sort" width="100" />
      <ElTableColumn label="操作" align="center" width="140">
        <template #default="scope">
          <ElButton type="primary" link @click="handleForm(scope.row.id)"> 修改 </ElButton>
          <ElButton type="danger" link @click="handleDelete(scope.row.id)"> 删除 </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </Dialog>

  <!-- 独立目录表单 -->
  <OaNoteCategoryForm ref="formRef" @success="handleSuccess" />
</template>
