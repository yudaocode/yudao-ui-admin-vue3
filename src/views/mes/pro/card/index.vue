<!-- 生产流转卡列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesProCardPageReqVO, MesProCardRespVO } from '@/api/mes/pro/card'

import { cancelCard, deleteCard, exportCard, getCardPage } from '@/api/mes/pro/card'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import download from '@/utils/download'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import { MesProCardStatusEnum } from '@/views/mes/utils/constants'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'

import CardForm from './modules/form.vue'

defineOptions({ name: 'MesProCard' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesProCardRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesProCardPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  workOrderId: undefined,
  itemId: undefined,
  batchCode: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof CardForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCardPage(queryParams)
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

/** 打开流转卡表单：新增、编辑、完成或查看详情 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消流转卡 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该流转卡？取消后不可恢复。')
    // 发起取消
    await cancelCard(id)
    message.success('取消成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 删除流转卡 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteCard(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出流转卡 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportCard(queryParams)
    download.excel(data, '生产流转卡.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【生产】生产排产、工序流转卡"
    url="https://doc.iocoder.cn/mes/pro/schedule-card/"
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
      <el-form-item label="流转卡编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入流转卡编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="生产工单" prop="workOrderId">
        <ProWorkOrderSelect
          v-model="queryParams.workOrderId"
          placeholder="请选择工单"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="产品" prop="itemId">
        <MdItemSelect v-model="queryParams.itemId" placeholder="请选择产品" class="!w-240px" />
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:pro-card:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-card:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="流转卡编码" align="center" prop="code" width="140">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="生产工单编号" align="center" prop="workOrderCode" width="140" />
      <el-table-column label="工单名称" align="center" prop="workOrderName" min-width="150" />
      <el-table-column label="批次号" align="center" prop="batchCode" width="120" />
      <el-table-column label="产品物料编码" align="center" prop="itemCode" width="120" />
      <el-table-column label="产品物料名称" align="center" prop="itemName" min-width="120" />
      <el-table-column label="规格型号" align="center" prop="specification" width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="流转数量" align="center" prop="transferedQuantity" width="100" />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-card:update']"
            v-if="scope.row.status === MesProCardStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-card:delete']"
            v-if="scope.row.status === MesProCardStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 已确认：执行、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:pro-card:finish']"
            v-if="scope.row.status === MesProCardStatusEnum.CONFIRMED"
          >
            完成
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:pro-card:update']"
            v-if="scope.row.status === MesProCardStatusEnum.CONFIRMED"
          >
            取消
          </el-button>
          <PrinterLabel
            :bizId="scope.row.id"
            :bizCode="scope.row.code"
            :bizType="BarcodeBizTypeEnum.PROCARD"
          />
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
  <CardForm ref="formRef" @success="handleRefresh" />
</template>
