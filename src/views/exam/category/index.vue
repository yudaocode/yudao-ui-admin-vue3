<!-- 分类管理页：题库、试卷、考试分类与知识点 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { ExamCategoryListReqVO, ExamCategoryRespVO } from '@/api/exam/category'

import { deleteCategory, getCategoryList, updateCategoryStatus } from '@/api/exam/category'
import { CommonStatusEnum, DICT_TYPE, ExamCategoryTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { eachTree, handleTree } from '@/utils/tree'

import CategoryForm from './modules/form.vue'

defineOptions({ name: 'ExamCategory' })

const route = useRoute()
const message = useMessage()

const loading = ref(true)
const list = ref<ExamCategoryRespVO[]>([])
const queryParams = reactive<ExamCategoryListReqVO>({
  type: getRouteType(),
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof CategoryForm>>()
const typeName = computed(() => getDictLabel(DICT_TYPE.EXAM_CATEGORY_TYPE, queryParams.type))

/** 从地址中解析分类类型，默认为题库分类 */
function getRouteType() {
  const type = Number(route.query.type)
  return getIntDictOptions(DICT_TYPE.EXAM_CATEGORY_TYPE).some((dict) => dict.value === type)
    ? type
    : ExamCategoryTypeEnum.BANK
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = handleTree(await getCategoryList(queryParams))
  } finally {
    loading.value = false
  }
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleRefresh()
}

/** 新增或编辑分类 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(queryParams.type, id, parentId)
}

/** 修改分类状态 */
async function handleStatusChange(row: ExamCategoryRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.name}」吗？`)
    // 发起修改
    await updateCategoryStatus(row.id, row.status)
    message.success('操作成功')
  } catch {
    // 取消或修改失败时，恢复原状态
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表，按状态筛选时及时移除不再命中的分类
  await handleRefresh()
}

/** 展开或折叠全部分类 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换父分类，不重建表格
  eachTree(list.value, (row: ExamCategoryRespVO) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 删除分类 */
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElTabs v-model="queryParams.type" @tab-change="handleReset">
      <ElTabPane
        v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_CATEGORY_TYPE)"
        :key="dict.value"
        :label="dict.label"
        :name="dict.value"
      />
    </ElTabs>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleRefresh"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleRefresh">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['exam:category:create']"
          type="primary"
          plain
          @click="handleForm(undefined, 0)"
        >
          <Icon icon="ep:plus" class="mr-5px" />
          新增{{ typeName }}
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
      <ElTableColumn label="名称" prop="name" min-width="220" show-overflow-tooltip />
      <ElTableColumn label="显示顺序" align="center" prop="sort" width="100" />
      <ElTableColumn label="引用数" align="center" prop="usedCount" width="100" />
      <ElTableColumn label="状态" align="center" width="100">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['exam:category:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="备注"
        align="center"
        prop="remark"
        min-width="140"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="190" fixed="right">
        <template #default="scope">
          <ElButton
            v-hasPermi="['exam:category:create']"
            link
            type="primary"
            @click="handleForm(undefined, scope.row.id)"
          >
            新增下级
          </ElButton>
          <ElButton
            v-hasPermi="['exam:category:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['exam:category:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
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
