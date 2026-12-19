<!-- 条码配置列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmBarcodeConfigPageReqVO,
  MesWmBarcodeConfigRespVO
} from '@/api/mes/wm/barcode/config'

import {
  deleteBarcodeConfig,
  getBarcodeConfigPage,
  updateBarcodeConfig
} from '@/api/mes/wm/barcode/config'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import BarcodeConfigForm from './modules/form.vue'

defineOptions({ name: 'MesWmBarcodeConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmBarcodeConfigRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmBarcodeConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  format: undefined,
  bizType: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof BarcodeConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBarcodeConfigPage(queryParams)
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

/** 新增或编辑条码配置 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除条码配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteBarcodeConfig(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 自动生成开关变更 */
async function handleAutoGenerateChange(row: MesWmBarcodeConfigRespVO) {
  const text = row.autoGenerateFlag ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}自动生成吗？`)
    await updateBarcodeConfig(row)
    message.success(`${text}成功`)
  } catch {
    row.autoGenerateFlag = !row.autoGenerateFlag
  }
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
      <el-form-item label="条码格式" prop="format">
        <el-select
          v-model="queryParams.format"
          placeholder="请选择条码格式"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_BARCODE_FORMAT)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['mes:wm-barcode-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" key="id" prop="id" width="100" />
      <el-table-column label="条码格式" align="center" key="format" prop="format" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_BARCODE_FORMAT" :value="scope.row.format" />
        </template>
      </el-table-column>
      <el-table-column label="业务类型" align="center" key="bizType" prop="bizType" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE" :value="scope.row.bizType" />
        </template>
      </el-table-column>
      <el-table-column
        label="内容格式"
        align="center"
        prop="contentFormat"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="内容样例"
        align="center"
        prop="contentExample"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="默认打印模板"
        align="center"
        prop="defaultTemplate"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="自动生成"
        align="center"
        key="autoGenerateFlag"
        prop="autoGenerateFlag"
        width="100"
      >
        <template #default="scope">
          <el-switch
            v-model="scope.row.autoGenerateFlag"
            @change="handleAutoGenerateChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" key="status" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:wm-barcode-config:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-barcode-config:delete']"
          >
            删除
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
  <BarcodeConfigForm ref="formRef" @success="handleRefresh" />
</template>
