<script setup lang="ts">
import type { OaContactCategoryRespVO } from '@/api/oa/contact/category'
import { deleteContactCategory, getContactCategoryList } from '@/api/oa/contact/category'

import OaContactCategoryForm from './oa-contact-category-form.vue'

defineOptions({ name: 'OaContactCategoryList' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const dialogVisible = ref(false) // 列表弹窗是否展示
const loading = ref(false) // 列表加载中
const list = ref<OaContactCategoryRespVO[]>([]) // 分类列表
const formRef = ref<InstanceType<typeof OaContactCategoryForm>>() // 表单 Ref
const emit = defineEmits<{ success: [] }>() // 分类变更通知

/** 打开分类管理 */
function open() {
  dialogVisible.value = true
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getContactCategoryList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑联系人分类 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 分类保存成功 */
async function handleSuccess() {
  await handleRefresh()
  emit('success')
}

/** 删除联系人分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm('删除分类后，原分类下的联系人将变为未分类，是否继续？')
  } catch {
    return
  }
  // 发起删除
  await deleteContactCategory(id)
  message.success(t('common.delSuccess'))
  // 刷新分类列表并通知父组件
  await handleRefresh()
  emit('success')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 联系人分类列表 -->
  <Dialog v-model="dialogVisible" title="管理联系人分类" width="640px">
    <div class="mb-12px flex justify-end">
      <ElButton type="primary" @click="handleForm()"> <Icon icon="ep:plus" /> 新增分类 </ElButton>
    </div>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="分类名称" prop="name" min-width="180" />
      <ElTableColumn label="排序" prop="sort" width="100" />
      <ElTableColumn label="操作" align="center" width="140">
        <template #default="scope">
          <ElButton type="primary" link @click="handleForm(scope.row.id)"> 修改 </ElButton>
          <ElButton type="danger" link @click="handleDelete(scope.row.id)"> 删除 </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </Dialog>

  <!-- 独立分类表单 -->
  <OaContactCategoryForm ref="formRef" @success="handleSuccess" />
</template>
