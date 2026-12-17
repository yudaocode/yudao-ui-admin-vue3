<!-- 待检任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesQcPendingInspectPageReqVO,
  MesQcPendingInspectRespVO
} from '@/api/mes/qc/pending-inspect'

import { getPendingInspectPage } from '@/api/mes/qc/pending-inspect'
import { DICT_TYPE, MesQcTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { IpqcForm } from '@/views/mes/qc/ipqc/components'
import { IqcForm } from '@/views/mes/qc/iqc/components'
import { OqcForm } from '@/views/mes/qc/oqc/components'
import { RqcForm } from '@/views/mes/qc/rqc/components'

defineOptions({ name: 'MesQcPendingInspect' })

const loading = ref(true)
const total = ref(0)
const list = ref<MesQcPendingInspectRespVO[]>([])
const queryParams = reactive<MesQcPendingInspectPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sourceDocCode: undefined,
  qcType: undefined,
  itemId: undefined
})
const queryFormRef = ref<FormInstance>()
const iqcFormRef = ref<InstanceType<typeof IqcForm>>()
const ipqcFormRef = ref<InstanceType<typeof IpqcForm>>()
const rqcFormRef = ref() // 预填的 clientId 等字段不在退货检验单 VO 中，不用 InstanceType 约束
const oqcFormRef = ref<InstanceType<typeof OqcForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPendingInspectPage(queryParams)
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

/** 新增来料检验单（IQC） */
function handleCreateIqc(row: MesQcPendingInspectRespVO) {
  iqcFormRef.value?.open('create', undefined, {
    sourceDocType: row.sourceDocType,
    sourceDocId: row.sourceDocId,
    sourceLineId: row.sourceLineId,
    sourceDocCode: row.sourceDocCode,
    vendorId: row.vendorId,
    itemId: row.itemId,
    receivedQuantity: row.quantity,
    receiveDate: row.recordTime,
    name: row.sourceDocCode + ' 来料检验单'
  })
}

/** 新增过程检验单（IPQC） */
function handleCreateIpqc(row: MesQcPendingInspectRespVO) {
  ipqcFormRef.value?.open('create', undefined, {
    sourceDocType: row.sourceDocType,
    sourceDocId: row.sourceDocId,
    sourceLineId: row.sourceLineId,
    sourceDocCode: row.sourceDocCode,
    itemId: row.itemId,
    workOrderId: row.workOrderId,
    workstationId: row.workstationId,
    taskId: row.taskId,
    checkQuantity: row.quantity,
    inspectDate: row.recordTime,
    name: row.sourceDocCode + ' 过程检验单'
  })
}

/** 新增退货检验单（RQC） */
function handleCreateRqc(row: MesQcPendingInspectRespVO) {
  rqcFormRef.value.open('create', undefined, {
    sourceDocType: row.sourceDocType,
    sourceDocId: row.sourceDocId,
    sourceLineId: row.sourceLineId,
    sourceDocCode: row.sourceDocCode,
    clientId: row.clientId,
    workOrderId: row.workOrderId,
    workstationId: row.workstationId,
    itemId: row.itemId,
    checkQuantity: row.quantity,
    inspectDate: row.recordTime,
    name: row.sourceDocCode + ' 退料检验单'
  })
}

/** 新增出货检验单（OQC） */
function handleCreateOqc(row: MesQcPendingInspectRespVO) {
  oqcFormRef.value?.open('create', undefined, {
    sourceDocType: row.sourceDocType,
    sourceDocId: row.sourceDocId,
    sourceLineId: row.sourceLineId,
    sourceDocCode: row.sourceDocCode,
    clientId: row.clientId,
    itemId: row.itemId,
    outQuantity: row.quantity,
    outDate: row.recordTime,
    name: row.sourceDocCode + ' 出货检验单'
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【质量】待检任务、检验结果、缺陷记录"
    url="https://doc.iocoder.cn/mes/qc/pending-inspect/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="来源单据编号" prop="sourceDocCode">
        <el-input
          v-model="queryParams.sourceDocCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="产品物料" prop="itemId">
        <MdItemSelect
          v-model="queryParams.itemId"
          placeholder="请选择产品物料"
          clearable
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="检验类型" prop="qcType">
        <el-select
          v-model="queryParams.qcType"
          placeholder="请选择检验类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="来源单据类型" align="center" prop="sourceDocType" width="130">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_QC_SOURCE_DOC_TYPE" :value="scope.row.sourceDocType" />
        </template>
      </el-table-column>
      <el-table-column label="来源单据编号" align="center" prop="sourceDocCode" width="160" />
      <el-table-column label="检验类型" align="center" prop="qcType" min-width="150">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_QC_TYPE" :value="scope.row.qcType" />
        </template>
      </el-table-column>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="130" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="150" />
      <el-table-column label="规格型号" align="center" prop="specification" width="130" />
      <el-table-column label="待检数量" align="center" prop="quantity" width="100" />
      <el-table-column label="单位" align="center" prop="unitName" width="80" />
      <el-table-column label="操作" align="center" fixed="right" width="130">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleCreateIqc(scope.row)"
            v-if="scope.row.qcType === MesQcTypeEnum.IQC"
            v-hasPermi="['mes:qc-iqc:create']"
          >
            来料检验
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleCreateIpqc(scope.row)"
            v-if="scope.row.qcType === MesQcTypeEnum.IPQC"
            v-hasPermi="['mes:qc-ipqc:create']"
          >
            过程检验
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleCreateRqc(scope.row)"
            v-if="scope.row.qcType === MesQcTypeEnum.RQC"
            v-hasPermi="['mes:qc-rqc:create']"
          >
            退料检验
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleCreateOqc(scope.row)"
            v-if="scope.row.qcType === MesQcTypeEnum.OQC"
            v-hasPermi="['mes:qc-oqc:create']"
          >
            出货检验
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <IqcForm ref="iqcFormRef" @success="handleRefresh" />
  <IpqcForm ref="ipqcFormRef" @success="handleRefresh" />
  <RqcForm ref="rqcFormRef" @success="handleRefresh" />
  <OqcForm ref="oqcFormRef" @success="handleRefresh" />
</template>
