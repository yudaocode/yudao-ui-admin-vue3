<!-- 商品品牌列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { WmsItemBrandPageReqVO, WmsItemBrandRespVO } from '@/api/wms/md/item/brand'

import { deleteItemBrand, exportItemBrand, getItemBrandPage } from '@/api/wms/md/item/brand'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import ItemBrandForm from './modules/form.vue'

defineOptions({ name: 'WmsItemBrand' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<WmsItemBrandRespVO[]>([])
const total = ref(0)
const queryParams = reactive<WmsItemBrandPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ItemBrandForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getItemBrandPage(queryParams)
    list.value = data.list
    total.value = data.total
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

/** 新增或编辑商品品牌 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除商品品牌 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteItemBrand(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出商品品牌 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportItemBrand(queryParams)
    download.excel(data, '商品品牌.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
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
      <el-form-item label="品牌编号" prop="code">
        <el-input
          v-model="queryParams.code"
          class="!w-240px"
          clearable
          placeholder="请输入品牌编号"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="品牌名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入品牌名称"
          @keyup.enter="handleQuery"
        />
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
          v-hasPermi="['wms:item-brand:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
        <el-button
          v-hasPermi="['wms:item-brand:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column align="center" label="品牌编号" prop="code" width="160" />
      <el-table-column align="center" label="品牌名称" prop="name" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <el-table-column align="center" label="操作" width="160">
        <template #default="scope">
          <el-button
            v-hasPermi="['wms:item-brand:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-hasPermi="['wms:item-brand:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ItemBrandForm ref="formRef" @success="handleRefresh" />
</template>
