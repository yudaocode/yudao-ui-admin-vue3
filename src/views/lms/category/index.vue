<!-- 课程分类树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { LmsCategoryListReqVO, LmsCategoryRespVO } from '@/api/lms/category'

import { deleteCategory, getCategoryList } from '@/api/lms/category'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { eachTree, handleTree } from '@/utils/tree'

import CategoryForm from './modules/form.vue'

defineOptions({ name: 'LmsCategory' })

const message = useMessage()

const loading = ref(true)
const list = ref<LmsCategoryRespVO[]>([])
const queryParams = reactive<LmsCategoryListReqVO>({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof CategoryForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCategoryList(queryParams)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑课程分类 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除课程分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCategory(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 展开或折叠全部课程分类 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换父分类，不重建表格
  eachTree(list.value, (row: Tree) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap data-testid="lms-category-search">
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="分类名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入分类名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['lms:category:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton plain type="danger" @click="handleToggleExpandAll">
          <Icon class="mr-5px" icon="ep:sort" />
          展开/折叠
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <!-- TODO DONE @AI：按照列来？检查下；已按要求改为独立「课程分类」树表菜单页，各字段按列展示，课程页左侧筛选树拆分为 components/tree-select.vue -->
  <ContentWrap data-testid="lms-category-table">
    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :default-expand-all="isExpandAll"
      row-key="id"
    >
      <ElTableColumn label="分类名称" min-width="200" prop="name" />
      <ElTableColumn align="center" label="显示顺序" prop="sort" width="120" />
      <ElTableColumn align="center" label="状态" prop="status" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="操作" width="200">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['lms:category:create']"
            link
            type="primary"
            @click="handleForm(undefined, row.id)"
          >
            新增下级
          </ElButton>
          <ElButton
            v-hasPermi="['lms:category:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['lms:category:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <CategoryForm ref="formRef" @success="handleRefresh" />
</template>
