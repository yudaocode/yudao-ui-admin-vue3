<!-- 课程分类树 -->
<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'

import type { LmsCategoryRespVO } from '@/api/lms/category'

import { deleteCategory, getSimpleCategoryList } from '@/api/lms/category'
import { CommonStatusEnum } from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'

import CategoryForm from './modules/form.vue'

defineOptions({ name: 'LmsCategoryTree' })
const emit = defineEmits<{ select: [categoryId: number | undefined]; change: [] }>()

const message = useMessage()

const loading = ref(false)
const filterText = ref('')
const categoryTree = ref<LmsCategoryRespVO[]>([])
const selectedId = ref<number>()
const treeRef = ref<TreeInstance>()
const formRef = ref<InstanceType<typeof CategoryForm>>()

/** 加载分类树 */
async function getTree() {
  loading.value = true
  try {
    const data = await getSimpleCategoryList()
    categoryTree.value = handleTree(data)
    await nextTick()
    treeRef.value?.setCurrentKey(selectedId.value)
    // 数据刷新后，重新应用名称过滤
    if (filterText.value) {
      treeRef.value?.filter(filterText.value)
    }
  } finally {
    loading.value = false
  }
}

/** 按名称过滤 */
function filterNode(name: string, data: Record<string, any>) {
  return !name || data.name.includes(name)
}

/** 点击分类；再次点击同一分类时取消选中 */
function handleNodeClick(data: LmsCategoryRespVO) {
  selectedId.value = selectedId.value === data.id ? undefined : data.id
  treeRef.value?.setCurrentKey(selectedId.value)
  emit('select', selectedId.value)
}

/** 新增或编辑分类 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteCategory(id)
  message.success('删除成功')
  // 删除选中的分类时，只触发 select，避免父组件重复查询
  if (selectedId.value === id) {
    selectedId.value = undefined
    await getTree()
    emit('select', undefined)
    return
  }
  await handleSuccess()
}

/** 分类变更后刷新 */
async function handleSuccess() {
  await getTree()
  emit('change')
}

watch(filterText, (value) => treeRef.value?.filter(value))

/** 初始化 */
onMounted(getTree)
</script>

<template>
  <div v-loading="loading">
    <div class="mb-12px flex gap-8px">
      <ElInput v-model="filterText" clearable placeholder="请输入分类名称">
        <template #prefix><Icon icon="ep:search" /></template>
      </ElInput>
      <ElButton
        v-hasPermi="['lms:category:create']"
        plain
        title="新增分类"
        type="primary"
        @click="handleForm()"
      >
        <Icon icon="ep:plus" />
      </ElButton>
    </div>
    <ElTree
      ref="treeRef"
      :data="categoryTree"
      :expand-on-click-node="false"
      :filter-node-method="filterNode"
      :props="defaultProps"
      default-expand-all
      highlight-current
      node-key="id"
      @node-click="handleNodeClick"
    >
      <template #default="{ data }">
        <div class="group flex min-w-0 flex-1 items-center justify-between pr-4px">
          <!-- TODO @AI：按照列来？检查下； -->
          <span
            :class="{
              'text-[var(--el-text-color-disabled)]': data.status !== CommonStatusEnum.ENABLE
            }"
            :title="data.name"
            class="truncate"
          >
            {{ data.name }}{{ data.status === CommonStatusEnum.ENABLE ? '' : '（停用）' }}
          </span>
          <span
            :class="selectedId === data.id ? 'inline' : 'hidden'"
            class="shrink-0 group-focus-within:inline group-hover:inline"
            @click.stop
          >
            <ElButton
              v-hasPermi="['lms:category:create']"
              link
              title="新增下级"
              type="primary"
              @click="handleForm(undefined, data.id)"
            >
              <Icon icon="ep:plus" />
            </ElButton>
            <ElButton
              v-hasPermi="['lms:category:update']"
              class="!ml-4px"
              link
              title="编辑"
              type="primary"
              @click="handleForm(data.id)"
            >
              <Icon icon="ep:edit" />
            </ElButton>
            <ElButton
              v-hasPermi="['lms:category:delete']"
              class="!ml-4px"
              link
              title="删除"
              type="danger"
              @click="handleDelete(data.id)"
            >
              <Icon icon="ep:delete" />
            </ElButton>
          </span>
        </div>
      </template>
    </ElTree>

    <!-- 表单弹窗 -->
    <CategoryForm ref="formRef" @success="handleSuccess" />
  </div>
</template>
