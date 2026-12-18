<!-- SN 码列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmSnGroupRespVO, MesWmSnPageReqVO } from '@/api/mes/wm/sn'

import {
  deleteSnBatch,
  exportSnDetailExcel,
  exportSnGroupExcel,
  getSnGroupPage
} from '@/api/mes/wm/sn'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MdItemSelect } from '@/views/mes/md/item/components'

import WmSnDetailDialog from './modules/detail.vue'
import WmSnGenerateForm from './modules/form.vue'

defineOptions({ name: 'MesWmSn' })

const message = useMessage()

const loading = ref(true)
const list = ref<MesWmSnGroupRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmSnPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  uuid: undefined,
  code: undefined,
  itemId: undefined,
  batchCode: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof WmSnGenerateForm>>()
const detailRef = ref<InstanceType<typeof WmSnDetailDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSnGroupPage(queryParams)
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

/** 生成 SN 码 */
function handleForm() {
  formRef.value?.open()
}

/** 查看 SN 码明细 */
function handleDetail(row: MesWmSnGroupRespVO) {
  detailRef.value?.open(row)
}

/** 删除 SN 码 */
async function handleDelete(uuid: string) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteSnBatch(uuid)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出 SN 码分组 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportSnGroupExcel(queryParams)
    download.excel(data, 'SN码分组.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 导出 SN 码明细 */
async function handleExportDetail(uuid: string) {
  try {
    await message.exportConfirm()
    // 发起导出
    const data = await exportSnDetailExcel(uuid)
    download.excel(data, 'SN码明细.xls')
  } catch {}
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
      <el-form-item label="SN 码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入 SN 码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="物料" prop="itemId">
        <MdItemSelect v-model="queryParams.itemId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="批次号" prop="batchCode">
        <el-input
          v-model="queryParams.batchCode"
          placeholder="请输入批次号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['mes:wm-sn:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 生成 SN 码
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-sn:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" stripe>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="150" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitName" min-width="80" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="SN 码数量" align="center" prop="count" min-width="100">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['mes:wm-sn:query']"
          >
            {{ scope.row.count }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column
        label="生成时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['mes:wm-sn:query']"
          >
            查看明细
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleExportDetail(scope.row.uuid)"
            v-hasPermi="['mes:wm-sn:export']"
          >
            导出明细
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.uuid)"
            v-hasPermi="['mes:wm-sn:delete']"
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

  <!-- 表单弹窗：生成 SN 码 -->
  <WmSnGenerateForm ref="formRef" @success="handleRefresh" />

  <!-- SN 码明细弹窗 -->
  <WmSnDetailDialog ref="detailRef" />
</template>
