<!-- 商品分类树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { deleteItemCategory, getItemCategoryList } from '@/api/wms/md/item/category'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { eachTree, handleTree } from '@/utils/tree'

import ItemCategoryForm from './modules/form.vue'

defineOptions({ name: 'WmsItemCategory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<WmsItemCategoryRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 100,
  code: undefined,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof ItemCategoryForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getItemCategoryList(queryParams)
    list.value = handleTree(data, 'id', 'parentId')
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑商品分类 */
function handleForm(id?: number, parentId?: number) {
  formRef.value?.open(id, parentId)
}

/** 删除商品分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteItemCategory(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 展开或折叠全部商品分类 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换父分类，不重建表格
  eachTree(list.value, (row) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="分类编号" prop="code">
        <el-input
          v-model="queryParams.code"
          class="!w-240px"
          clearable
          placeholder="请输入分类编号"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="分类名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入分类名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="分类状态" prop="status">
        <el-select
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择分类状态"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
        <el-button
          v-hasPermi="['wms:item-category:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
        <el-button plain type="danger" @click="handleToggleExpandAll">
          <Icon class="mr-5px" icon="ep:sort" />
          展开/折叠
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :default-expand-all="isExpandAll"
      :show-overflow-tooltip="true"
      :stripe="true"
      row-key="id"
    >
      <el-table-column label="分类名称" prop="name" />
      <el-table-column align="center" label="分类编号" prop="code" width="160" />
      <el-table-column align="center" label="排序" prop="sort" width="120" />
      <el-table-column align="center" label="状态" prop="status" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <el-table-column align="center" label="操作" width="240">
        <template #default="scope">
          <el-button
            v-hasPermi="['wms:item-category:create']"
            link
            type="primary"
            @click="handleForm(undefined, scope.row.id)"
          >
            新增下级
          </el-button>
          <el-button
            v-hasPermi="['wms:item-category:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-hasPermi="['wms:item-category:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ItemCategoryForm ref="formRef" @success="handleRefresh" />
</template>
