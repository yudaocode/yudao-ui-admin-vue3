<!-- 往来企业列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { WmsMerchantPageReqVO, WmsMerchantRespVO } from '@/api/wms/md/merchant'

import { deleteMerchant, exportMerchant, getMerchantPage } from '@/api/wms/md/merchant'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'

import MerchantForm from './modules/form.vue'

defineOptions({ name: 'WmsMerchant' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<WmsMerchantRespVO[]>([])
const total = ref(0)
const queryParams = reactive<WmsMerchantPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof MerchantForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMerchantPage(queryParams)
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

/** 新增或编辑往来企业 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除往来企业 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMerchant(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出往来企业 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportMerchant(queryParams)
    download.excel(data, '往来企业.xls')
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
  <DocAlert
    title="【基础】往来企业（供应商、客户）"
    url="https://doc.iocoder.cn/wms/md/merchant/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="120px"
    >
      <el-form-item label="往来企业编号" prop="code">
        <el-input
          v-model="queryParams.code"
          class="!w-240px"
          clearable
          placeholder="请输入往来企业编号"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="往来企业名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入往来企业名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="往来企业类型" prop="type">
        <el-select
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择往来企业类型"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.WMS_MERCHANT_TYPE)"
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
        <el-button v-hasPermi="['wms:merchant:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
        <el-button
          v-hasPermi="['wms:merchant:export']"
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
      <el-table-column align="center" label="往来企业编号" prop="code" width="160" />
      <el-table-column align="center" label="往来企业名称" prop="name" min-width="160" />
      <el-table-column align="center" label="往来企业类型" prop="type" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.WMS_MERCHANT_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="级别" prop="level" width="100" />
      <el-table-column align="center" label="联系人" prop="contact" width="120" />
      <el-table-column align="center" label="备注" prop="remark" min-width="160" />
      <el-table-column align="center" label="操作" width="160">
        <template #default="scope">
          <el-button
            v-hasPermi="['wms:merchant:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-hasPermi="['wms:merchant:delete']"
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
  <MerchantForm ref="formRef" @success="handleRefresh" />
</template>
