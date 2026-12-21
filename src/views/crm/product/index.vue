<!-- 产品列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmProductPageReqVO, CrmProductRespVO } from '@/api/crm/product'

import { deleteProduct, exportProduct, getProductPage } from '@/api/crm/product'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import { ProductForm } from './components'

defineOptions({ name: 'CrmProduct' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmProductRespVO[]>([])
const queryParams = reactive<CrmProductPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ProductForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductPage(queryParams)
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

/** 新增或编辑产品 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看产品详情 */
function handleDetail(id: number) {
  push({ name: 'CrmProductDetail', params: { id } })
}

/** 删除产品 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProduct(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出产品 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportProduct(queryParams)
    download.excel(data, '产品.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【产品】产品管理、产品分类" url="https://doc.iocoder.cn/crm/product/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="产品名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入产品名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_PRODUCT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"> <Icon icon="ep:search" class="mr-5px" /> 搜索 </ElButton>
        <ElButton @click="handleReset"> <Icon icon="ep:refresh" class="mr-5px" /> 重置 </ElButton>
        <ElButton type="primary" @click="handleForm()" v-hasPermi="['crm:product:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['crm:product:export']"
        >
          <Icon icon="ep:download" class="mr-5px" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="产品名称" align="center" prop="name" width="160">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="产品类型" align="center" prop="categoryName" width="160" />
      <ElTableColumn label="产品单位" align="center" prop="unit">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="scope.row.unit" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="产品编码" align="center" prop="no" />
      <ElTableColumn
        label="价格（元）"
        align="center"
        prop="price"
        :formatter="yuanFormatter"
        width="100"
      />
      <ElTableColumn label="产品描述" align="center" prop="description" width="150" />
      <ElTableColumn label="上架状态" align="center" prop="status" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_PRODUCT_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="负责人" align="center" prop="ownerUserName" width="120" />
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="创建人" align="center" prop="creatorName" width="120" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" fixed="right" width="160">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['crm:product:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['crm:product:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ProductForm ref="formRef" @success="handleRefresh" />
</template>
