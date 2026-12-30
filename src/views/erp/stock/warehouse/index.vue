<!-- 仓库列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ErpImportRespVO,
  ErpWarehousePageReqVO,
  ErpWarehouseRespVO
} from '@/api/erp/stock/warehouse'

import {
  deleteWarehouse,
  exportWarehouse,
  getWarehousePage,
  importWarehouse,
  importWarehouseTemplate,
  updateWarehouseDefaultStatus
} from '@/api/erp/stock/warehouse'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import WarehouseForm from './modules/form.vue'

defineOptions({ name: 'ErpWarehouse' })

const message = useMessage()

const loading = ref(true)
const list = ref<ErpWarehouseRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpWarehousePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof WarehouseForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWarehousePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑仓库 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除仓库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteWarehouse(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导入仓库 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接导入结果，失败原因最多展示 10 条 */
function formatImportResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10)
}

/** 导出仓库 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportWarehouse(queryParams)
    download.excel(data, '仓库.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 更新仓库默认状态 */
async function handleDefaultStatusChange(row: ErpWarehouseRespVO) {
  const text = row.defaultStatus ? '设置' : '取消'
  try {
    await message.confirm('确认要' + text + '"' + row.name + '"默认吗?')
    // 发起更新
    await updateWarehouseDefaultStatus(row.id, row.defaultStatus as boolean)
  } catch {
    // 取消后，进行恢复按钮
    row.defaultStatus = !row.defaultStatus
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="【库存】产品库存、库存明细" url="https://doc.iocoder.cn/erp/stock/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="仓库名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入仓库名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="仓库状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择仓库状态"
          clearable
          class="!w-240px"
        >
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
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['erp:warehouse:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton type="warning" plain @click="handleImport" v-hasPermi="['erp:warehouse:create']">
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:warehouse:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="仓库名称" align="center" prop="name" />
      <ElTableColumn label="仓库地址" align="center" prop="address" />
      <ElTableColumn
        label="仓储费"
        align="center"
        prop="warehousePrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        label="搬运费"
        align="center"
        prop="truckagePrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn label="负责人" align="center" prop="principal" />
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn label="排序" align="center" prop="sort" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否默认" align="center" prop="defaultStatus">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.defaultStatus"
            :active-value="true"
            :inactive-value="false"
            :disabled="!checkPermi(['erp:warehouse:update'])"
            @change="handleDefaultStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:warehouse:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:warehouse:delete']"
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
  <WarehouseForm ref="formRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <ExcelImportForm
    ref="importFormRef"
    title="仓库导入"
    :import-api="importWarehouse"
    :template-api="importWarehouseTemplate"
    template-file-name="仓库导入模板.xls"
    update-support-text="是否更新已经存在的仓库数据"
    :format-result="formatImportResult"
    @success="handleRefresh"
  />
</template>
