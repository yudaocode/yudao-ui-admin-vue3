<!-- 物料产品列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesMdItemPageReqVO, MesMdItemRespVO } from '@/api/mes/md/item'

import { deleteItem, exportItem, getItemPage, updateItemStatus } from '@/api/mes/md/item'
import { DICT_TYPE, CommonStatusEnum, BarcodeBizTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { BarcodeDetail, PrinterLabel } from '@/views/mes/wm/barcode/components'

import { MdItemForm } from './components'
import MdItemImportForm from './modules/import-form.vue'
import { MdItemTypeTree } from './type/components'

defineOptions({ name: 'MesMdItem' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesMdItemRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesMdItemPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  itemTypeId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof MdItemForm>>()
const importFormRef = ref<InstanceType<typeof MdItemImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getItemPage(queryParams)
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
  queryParams.itemTypeId = undefined
  handleQuery()
}

/** 处理分类树节点点击 */
function handleTypeNodeClick(row: any) {
  queryParams.itemTypeId = row?.id
  handleQuery()
}

/** 新增、编辑或查看物料产品 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 切换物料状态 */
async function handleStatusChange(row: MesMdItemRespVO) {
  // 修改状态的二次确认
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要"' + text + '""' + row.name + '"物料吗?')
    // 发起修改状态
    await updateItemStatus(row.id, row.status)
  } catch {
    // 取消后，恢复按钮
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除物料产品 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteItem(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导入物料产品 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出物料产品 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportItem(queryParams)
    download.excel(data, '物料产品.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【基础】物料产品、分类、计量单位" url="https://doc.iocoder.cn/mes/md/product/" />

  <ElRow :gutter="20">
    <!-- 左侧分类树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <MdItemTypeTree @node-click="handleTypeNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          class="-mb-15px"
          :model="queryParams"
          ref="queryFormRef"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="物料编码" prop="code">
            <ElInput
              v-model="queryParams.code"
              placeholder="请输入物料编码"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="物料名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入物料名称"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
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
            <ElButton
              type="primary"
              plain
              @click="handleForm('create')"
              v-hasPermi="['mes:md-item:create']"
            >
              <Icon icon="ep:plus" class="mr-5px" /> 新增
            </ElButton>
            <ElButton
              type="warning"
              plain
              @click="handleImport"
              v-hasPermi="['mes:md-item:import']"
            >
              <Icon icon="ep:upload" class="mr-5px" /> 导入
            </ElButton>
            <ElButton
              type="success"
              plain
              @click="handleExport"
              :loading="exportLoading"
              v-hasPermi="['mes:md-item:export']"
            >
              <Icon icon="ep:download" class="mr-5px" /> 导出
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
          <ElTableColumn label="物料编码" align="center" prop="code">
            <template #default="scope">
              <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
                {{ scope.row.code }}
              </ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn label="物料名称" align="center" prop="name" />
          <ElTableColumn label="规格型号" align="center" prop="specification" />
          <ElTableColumn label="单位" align="center" prop="unitMeasureName" />
          <ElTableColumn label="物料分类" align="center" prop="itemTypeName" />
          <ElTableColumn label="物料/产品" align="center" prop="itemOrProduct">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT" :value="scope.row.itemOrProduct" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="安全库存" align="center" prop="safeStockFlag">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.safeStockFlag" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="状态" align="center" prop="status" width="80">
            <template #default="scope">
              <ElSwitch
                v-model="scope.row.status"
                :active-value="0"
                :inactive-value="1"
                @change="handleStatusChange(scope.row)"
                :disabled="!checkPermi(['mes:md-item:update'])"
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
          <ElTableColumn label="操作" align="center" width="200">
            <template #default="scope">
              <ElButton
                link
                type="primary"
                @click="handleForm('update', scope.row.id)"
                v-hasPermi="['mes:md-item:update']"
              >
                编辑
              </ElButton>
              <ElButton
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:md-item:delete']"
              >
                删除
              </ElButton>
              <PrinterLabel
                :bizId="scope.row.id"
                :bizCode="scope.row.code"
                :bizType="BarcodeBizTypeEnum.ITEM"
              />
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
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <MdItemForm ref="formRef" @success="handleRefresh" />
  <!-- 物料导入对话框 -->
  <MdItemImportForm ref="importFormRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
