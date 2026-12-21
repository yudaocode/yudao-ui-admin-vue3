<!-- 供应商列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesMdVendorPageReqVO, MesMdVendorRespVO } from '@/api/mes/md/vendor'

import { deleteVendor, exportVendor, getVendorPage } from '@/api/mes/md/vendor'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'

import MdVendorForm from './modules/form.vue'
import MdVendorImportForm from './modules/import-form.vue'

defineOptions({ name: 'MesMdVendor' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesMdVendorRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesMdVendorPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  nickname: undefined,
  englishName: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof MdVendorForm>>()
const importFormRef = ref<InstanceType<typeof MdVendorImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVendorPage(queryParams)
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

/** 新增、编辑或查看供应商 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除供应商 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteVendor(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导入供应商 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出供应商 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportVendor(queryParams)
    download.excel(data, '供应商.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【基础】客户管理、供应商管理"
    url="https://doc.iocoder.cn/mes/md/client-vendor/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <ElFormItem label="供应商编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入供应商编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="供应商名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入供应商名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="供应商简称" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          placeholder="请输入供应商简称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="英文名称" prop="englishName">
        <ElInput
          v-model="queryParams.englishName"
          placeholder="请输入英文名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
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
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:md-vendor:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton type="warning" plain @click="handleImport" v-hasPermi="['mes:md-vendor:import']">
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:md-vendor:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="供应商编码" align="center" prop="code" width="120">
        <template #default="scope">
          <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="供应商名称" align="center" prop="name" min-width="180" />
      <ElTableColumn label="供应商简称" align="center" prop="nickname" width="100" />
      <ElTableColumn label="供应商等级" align="center" prop="level" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_VENDOR_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="供应商评分" align="center" prop="score" width="100" />
      <ElTableColumn label="供应商电话" align="center" prop="telephone" width="130" />
      <ElTableColumn label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn label="操作" align="center" width="120" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:md-vendor:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:md-vendor:delete']"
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
  <MdVendorForm ref="formRef" @success="handleRefresh" />
  <!-- 供应商导入对话框 -->
  <MdVendorImportForm ref="importFormRef" @success="handleRefresh" />
</template>
