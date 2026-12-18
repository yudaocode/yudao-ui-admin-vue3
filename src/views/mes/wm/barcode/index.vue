<!-- 条码清单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmBarcodePageReqVO, MesWmBarcodeRespVO } from '@/api/mes/wm/barcode'

import { deleteBarcode, exportBarcode, getBarcodePage } from '@/api/mes/wm/barcode'
import { Barcode } from '@/components/barcode'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { BizPrintDialog } from '@/views/report/ajreport/print/components'

import { BarcodeDetail } from './components'
import { buildBarcodePrintData } from './components/print-data'
import BarcodeForm from './modules/form.vue'

defineOptions({ name: 'MesWmBarcode' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const list = ref<MesWmBarcodeRespVO[]>([])
const total = ref(0)
const selectedIds = ref<number[]>([])
const selectedRows = ref<MesWmBarcodeRespVO[]>([])
const queryParams = reactive<MesWmBarcodePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bizType: undefined,
  bizCode: undefined,
  bizName: undefined,
  content: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof BarcodeForm>>()
const viewDialogRef = ref<InstanceType<typeof BarcodeDetail>>()
const templatePrintRef = ref<InstanceType<typeof BizPrintDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBarcodePage(queryParams)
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

/** 新增或编辑条码 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除条码 */
async function handleDelete(id?: number) {
  const ids = id ? [id] : selectedIds.value
  try {
    await message.delConfirm()
    // 发起删除
    await Promise.all(ids.map((id) => deleteBarcode(id)))
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 多选框选中数据 */
function handleSelectionChange(selection: MesWmBarcodeRespVO[]) {
  selectedIds.value = selection.map((item) => item.id)
  selectedRows.value = selection
}

/** 导出条码清单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportBarcode(queryParams)
    download.excel(data, '条码清单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/**
 * 模板打印：只用勾选的已加载行（跳过尚无条码内容的行），不重新读取条码。
 * 按条码配置绑定的打印模板编码批量打印，要求勾选行绑定同一个模板编码
 */
function handleTemplatePrint() {
  const rows = selectedRows.value.filter((row) => row.content)
  if (!rows.length) {
    message.warning('勾选的条码都没有条码内容，无法打印')
    return
  }
  // 校验绑定：有未绑定的行，或绑定了不同模板，都不批量打印
  const codes = new Set(rows.map((row) => row.printTemplateCode || ''))
  if (codes.has('')) {
    message.warning(
      '勾选的条码中有业务类型未在条码配置中绑定打印模板，无法批量模板打印；可在条码配置中绑定模板，或在「查看」中逐条打印'
    )
    return
  }
  if (codes.size > 1) {
    message.warning(
      `勾选的条码绑定了不同的打印模板（${[...codes].join('、')}），请按业务类型分开勾选后再打印`
    )
    return
  }
  if (rows.length < selectedRows.value.length) {
    message.warning(`已跳过 ${selectedRows.value.length - rows.length} 条无条码内容的记录`)
  }
  const printTime = new Date()
  templatePrintRef.value?.open(
    rows.map((row) => buildBarcodePrintData(row, printTime)),
    rows[0].printTemplateCode!
  )
}

/** 查看条码 */
function handleView(row: MesWmBarcodeRespVO) {
  viewDialogRef.value?.open(row)
}

/** 查看条码 - 打开详情弹窗 */
function handleBarcode(row: MesWmBarcodeRespVO) {
  handleView(row)
}

/** 条码设置 */
function handleConfig() {
  push({ name: 'MesWmBarcodeConfig' })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】仓库与库区库位、条码赋码、SN码"
    url="https://doc.iocoder.cn/mes/wm/warehouse-setup/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="业务类型" prop="bizType">
        <el-select
          v-model="queryParams.bizType"
          placeholder="请选择业务类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="业务编码" prop="bizCode">
        <el-input
          v-model="queryParams.bizCode"
          placeholder="请输入业务编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="业务名称" prop="bizName">
        <el-input
          v-model="queryParams.bizName"
          placeholder="请输入业务名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="条码内容" prop="content">
        <el-input
          v-model="queryParams.content"
          placeholder="请输入条码内容"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['mes:wm-barcode:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          @click="handleDelete()"
          :disabled="!selectedIds.length"
          v-hasPermi="['mes:wm-barcode:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 删除
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleConfig"
          v-hasPermi="['mes:wm-barcode-config:query']"
        >
          <Icon icon="ep:setting" class="mr-5px" /> 条码设置
        </el-button>
        <el-button
          type="warning"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-barcode:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
        <el-button
          plain
          @click="handleTemplatePrint"
          :disabled="!selectedRows.length"
          v-hasPermi="['mes:wm-barcode:query']"
        >
          <Icon icon="ep:document" class="mr-5px" /> 模板打印
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="条码" align="center" width="150">
        <template #default="scope">
          <div class="flex justify-center items-center">
            <Barcode
              v-if="scope.row.content"
              :content="scope.row.content"
              :format="scope.row.format"
              :width="120"
              :height="60"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="条码格式" align="center" prop="format">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_BARCODE_FORMAT" :value="scope.row.format" />
        </template>
      </el-table-column>
      <el-table-column label="业务类型" align="center" prop="bizType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE" :value="scope.row.bizType" />
        </template>
      </el-table-column>
      <el-table-column label="条码内容" align="center" prop="content" show-overflow-tooltip />
      <el-table-column label="业务编码" align="center" prop="bizCode" />
      <el-table-column label="业务名称" align="center" prop="bizName" show-overflow-tooltip />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="220px" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleView(scope.row)"
            v-hasPermi="['mes:wm-barcode:query']"
          >
            查看
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:wm-barcode:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-barcode:delete']"
          >
            删除
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:wm-barcode:query']"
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
  <BarcodeForm ref="formRef" @success="handleRefresh" />

  <!-- 查看弹窗 -->
  <BarcodeDetail ref="viewDialogRef" />
  <!-- 模板打印（HiPrint 打印模板）：勾选的已加载行 -->
  <BizPrintDialog ref="templatePrintRef" title="MES 仓储条码" />
</template>
