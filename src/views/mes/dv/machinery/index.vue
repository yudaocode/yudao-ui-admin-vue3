<!-- 设备台账列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesDvMachineryPageReqVO, MesDvMachineryRespVO } from '@/api/mes/dv/machinery'
import type { MesMdWorkshopRespVO } from '@/api/mes/md/workstation/workshop'

import { deleteMachinery, exportMachinery, getMachineryPage } from '@/api/mes/dv/machinery'
import { getSimpleWorkshopList } from '@/api/mes/md/workstation/workshop'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import MachineryForm from './modules/form.vue'
import MachineryImportForm from './modules/import-form.vue'
import { MachineryTypeTree } from './type/components'

defineOptions({ name: 'MesDvMachinery' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesDvMachineryRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesDvMachineryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  machineryTypeId: undefined,
  workshopId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof MachineryForm>>()
const importFormRef = ref<InstanceType<typeof MachineryImportForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()
const workshopList = ref<MesMdWorkshopRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMachineryPage(queryParams)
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
  queryParams.machineryTypeId = undefined
  handleQuery()
}

/** 处理分类树节点点击 */
function handleTypeNodeClick(row: any) {
  queryParams.machineryTypeId = row?.id
  handleQuery()
}

/** 新增、编辑或查看设备台账 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除设备台账 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMachinery(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 查看设备条码 */
async function handleBarcode(row: MesDvMachineryRespVO) {
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.MACHINERY,
    row.code,
    row.name
  )
}

/** 导入设备台账 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出设备台账 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportMachinery(queryParams)
    download.excel(data, '设备台账.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载车间列表
  workshopList.value = await getSimpleWorkshopList()
})
</script>

<template>
  <DocAlert title="【设备】设备类型、设备台账" url="https://doc.iocoder.cn/mes/dv/device/" />

  <ElRow :gutter="20">
    <!-- 左侧分类树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <MachineryTypeTree @node-click="handleTypeNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <ContentWrap>
        <!-- 搜索 -->
        <ElForm
          class="-mb-15px"
          :model="queryParams"
          ref="queryFormRef"
          :inline="true"
          label-width="100px"
        >
          <ElFormItem label="设备编码" prop="code">
            <ElInput
              v-model="queryParams.code"
              placeholder="请输入设备编码"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="设备名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入设备名称"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="所属车间" prop="workshopId">
            <ElSelect
              v-model="queryParams.workshopId"
              placeholder="请选择所属车间"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="item in workshopList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="设备状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_MACHINERY_STATUS)"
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
              v-hasPermi="['mes:dv-machinery:create']"
            >
              <Icon icon="ep:plus" class="mr-5px" /> 新增
            </ElButton>
            <ElButton
              type="warning"
              plain
              @click="handleImport"
              v-hasPermi="['mes:dv-machinery:import']"
            >
              <Icon icon="ep:upload" class="mr-5px" /> 导入
            </ElButton>
            <ElButton
              type="success"
              plain
              @click="handleExport"
              :loading="exportLoading"
              v-hasPermi="['mes:dv-machinery:export']"
            >
              <Icon icon="ep:download" class="mr-5px" /> 导出
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
          <ElTableColumn label="设备编码" align="center" prop="code" width="120">
            <template #default="scope">
              <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
                {{ scope.row.code }}
              </ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn label="设备名称" align="center" prop="name" min-width="150" />
          <ElTableColumn label="品牌" align="center" prop="brand" width="100" />
          <ElTableColumn label="规格型号" align="center" prop="specification" width="120" />
          <ElTableColumn label="设备类型" align="center" prop="machineryTypeName" width="120" />
          <ElTableColumn label="所属车间" align="center" prop="workshopName" width="120" />
          <ElTableColumn label="设备状态" align="center" prop="status" width="100">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.MES_DV_MACHINERY_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="最近点检时间"
            align="center"
            prop="lastCheckTime"
            :formatter="dateTimeColumnFormatter"
            width="180px"
          />
          <ElTableColumn
            label="最近保养时间"
            align="center"
            prop="lastMaintenTime"
            :formatter="dateTimeColumnFormatter"
            width="180px"
          />
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="180px"
          />
          <ElTableColumn label="操作" align="center" width="170" fixed="right">
            <template #default="scope">
              <ElButton
                link
                type="primary"
                @click="handleForm('update', scope.row.id)"
                v-hasPermi="['mes:dv-machinery:update']"
              >
                编辑
              </ElButton>
              <ElButton
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:dv-machinery:delete']"
              >
                删除
              </ElButton>
              <ElButton
                link
                type="primary"
                @click="handleBarcode(scope.row)"
                v-hasPermi="['mes:dv-machinery:query']"
              >
                条码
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
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <MachineryForm ref="formRef" @success="handleRefresh" />
  <!-- 设备导入对话框 -->
  <MachineryImportForm ref="importFormRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
