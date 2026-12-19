<!-- 物料产品分类树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { MesMdItemTypeRespVO } from '@/api/mes/md/item/type'

import { deleteItemType, getItemTypeList } from '@/api/mes/md/item/type'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { eachTree, handleTree } from '@/utils/tree'

import MdItemTypeForm from './modules/form.vue'

defineOptions({ name: 'MesMdItemType' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesMdItemTypeRespVO[]>([])
const queryParams = reactive({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof MdItemTypeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getItemTypeList(queryParams)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑物料产品分类 */
function handleForm(id?: number, parentId?: number) {
  formRef.value?.open(id, parentId)
}

/** 删除物料产品分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteItemType(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 展开或折叠全部物料产品分类 */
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
  <DocAlert title="【基础】物料产品、分类、计量单位" url="https://doc.iocoder.cn/mes/md/product/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="分类名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入分类名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['mes:md-item-type:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button type="danger" plain @click="handleToggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" /> 展开/折叠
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
      :stripe="true"
      :show-overflow-tooltip="true"
      row-key="id"
      :default-expand-all="isExpandAll"
    >
      <el-table-column label="分类名称" align="left" prop="name" />
      <el-table-column label="分类编码" align="center" prop="code" />
      <el-table-column label="物料/产品" align="center" prop="itemOrProduct">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT" :value="scope.row.itemOrProduct" />
        </template>
      </el-table-column>
      <el-table-column label="排序" align="center" prop="sort" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="200">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(undefined, scope.row.id)"
            v-hasPermi="['mes:md-item-type:create']"
          >
            新增子分类
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:md-item-type:update']"
          >
            编辑
          </el-button>
          <el-button
            v-if="scope.row.parentId !== 0"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:md-item-type:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <MdItemTypeForm ref="formRef" @success="handleRefresh" />
</template>
