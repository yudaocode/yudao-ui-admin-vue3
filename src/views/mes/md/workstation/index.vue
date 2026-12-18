<!-- 工作站列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesMdWorkstationPageReqVO, MesMdWorkstationRespVO } from '@/api/mes/md/workstation'

import { deleteWorkstation, exportWorkstation, getWorkstationPage } from '@/api/mes/md/workstation'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { ProProcessSelect } from '@/views/mes/pro/process/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import { MdWorkshopSelect } from './workshop/components'
import WorkstationForm from './modules/form.vue'

defineOptions({ name: 'MesMdWorkstation' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesMdWorkstationRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesMdWorkstationPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  workshopId: undefined,
  processId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof WorkstationForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkstationPage(queryParams)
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

/** 新增、编辑或查看工作站 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除工作站 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteWorkstation(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看工位条码 */
async function handleBarcode(row: MesMdWorkstationRespVO) {
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.WORKSTATION,
    row.code,
    row.name
  )
}

/** 导出工作站 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportWorkstation(queryParams)
    download.excel(data, '工作站.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【基础】车间设置、工作站设置" url="https://doc.iocoder.cn/mes/md/workshop/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <el-form-item label="工作站编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入工作站编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="工作站名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入工作站名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="所在车间" prop="workshopId">
        <MdWorkshopSelect
          v-model="queryParams.workshopId"
          placeholder="请选择车间"
          clearable
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="所属工序" prop="processId">
        <ProProcessSelect
          v-model="queryParams.processId"
          placeholder="请选择工序"
          clearable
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
          @click="handleForm('create')"
          v-hasPermi="['mes:md-workstation:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:md-workstation:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="工作站编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <el-link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="工作站名称" align="center" prop="name" min-width="150" />
      <el-table-column label="工作站地点" align="center" prop="address" min-width="150" />
      <el-table-column label="所在车间" align="center" prop="workshopName" min-width="120" />
      <el-table-column label="所属工序" align="center" prop="processName" min-width="120" />
      <el-table-column label="状态" align="center" prop="status" min-width="100">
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
      <el-table-column label="操作" align="center" width="190">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:md-workstation:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:md-workstation:delete']"
          >
            删除
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:md-workstation:query']"
          >
            条码
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <WorkstationForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
