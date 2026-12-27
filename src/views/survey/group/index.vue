<!-- 问卷分组树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { SurveyGroupListReqVO, SurveyGroupRespVO } from '@/api/survey/group'

import { deleteSurveyGroup, getSurveyGroupList } from '@/api/survey/group'
import { eachTree, handleTree } from '@/utils/tree'

import SurveyGroupForm from './modules/form.vue'

defineOptions({ name: 'SurveyGroup' })

const message = useMessage()

const loading = ref(true)
const list = ref<SurveyGroupRespVO[]>([])
const queryParams = reactive<SurveyGroupListReqVO>({
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof SurveyGroupForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSurveyGroupList(queryParams)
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

/** 新增或编辑分组 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除分组 */
async function handleDelete(row: SurveyGroupRespVO) {
  try {
    await message.delConfirm(`确定删除分组「${row.name}」吗？分组内的问卷会移到未分组。`)
  } catch {
    return
  }
  // 发起删除
  await deleteSurveyGroup(row.id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 展开或折叠全部分组 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换上级分组，不重建表格
  eachTree(list.value, (row: SurveyGroupRespVO) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 初始化 */
onMounted(handleQuery)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 从其它页面返回时刷新问卷数量 */
onActivated(async () => {
  if (activated) {
    await handleRefresh()
  }
  activated = true
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="分组名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入分组名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['survey:group:create']" type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
        <ElButton type="danger" plain @click="handleToggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" />
          展开/折叠
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="list"
      row-key="id"
      :default-expand-all="isExpandAll"
    >
      <ElTableColumn prop="name" label="分组名称" min-width="240" show-overflow-tooltip />
      <ElTableColumn prop="sort" label="排序" align="center" width="120" />
      <ElTableColumn prop="surveyCount" label="问卷数量" align="center" width="120" />
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            v-hasPermi="['survey:group:create']"
            link
            type="primary"
            @click="handleForm(undefined, scope.row.id)"
          >
            新增下级
          </ElButton>
          <ElButton
            v-hasPermi="['survey:group:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['survey:group:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <SurveyGroupForm ref="formRef" @success="handleRefresh" />
</template>
