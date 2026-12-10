<!-- 设备保养记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesDvMaintenRecordPageReqVO,
  MesDvMaintenRecordRespVO
} from '@/api/mes/dv/mainten-record'

import {
  deleteMaintenRecord,
  exportMaintenRecord,
  getMaintenRecordPage
} from '@/api/mes/dv/mainten-record'
import { DICT_TYPE } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter } from '@/utils/formatTime'
import { DvCheckPlanSelect } from '@/views/mes/dv/checkplan/components'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import { MesDvMaintenRecordStatusEnum } from '@/views/mes/utils/constants'
import { UserSelectV2 } from '@/views/system/user/components'

import MaintenRecordForm from './modules/form.vue'

defineOptions({ name: 'MesDvMaintenRecord' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesDvMaintenRecordRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesDvMaintenRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: undefined,
  machineryId: undefined,
  userId: undefined,
  maintenTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof MaintenRecordForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMaintenRecordPage(queryParams)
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

/** 新增、编辑或查看设备保养记录 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除设备保养记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMaintenRecord(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出设备保养记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportMaintenRecord(queryParams)
    download.excel(data, '设备保养记录.xls')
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
    title="【设备】点检记录、保养记录、维修单"
    url="https://doc.iocoder.cn/mes/dv/check-record/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="90px"
    >
      <el-form-item label="保养计划" prop="planId">
        <DvCheckPlanSelect v-model="queryParams.planId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="设备" prop="machineryId">
        <DvMachinerySelect v-model="queryParams.machineryId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="保养人" prop="userId">
        <UserSelectV2 v-model="queryParams.userId" placeholder="请选择保养人" class="!w-240px" />
      </el-form-item>
      <el-form-item label="保养时间" prop="maintenTime">
        <el-date-picker
          v-model="queryParams.maintenTime"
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
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:dv-mainten-record:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:dv-mainten-record:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="设备编码" align="center" prop="machineryCode" min-width="160">
        <template #default="scope">
          <el-button
            v-hasPermi="['mes:dv-mainten-record:query']"
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
          >
            {{ scope.row.machineryCode }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="设备名称" align="center" prop="machineryName" />
      <el-table-column label="品牌" align="center" prop="machineryBrand" />
      <el-table-column label="规格型号" align="center" prop="machinerySpecification" />
      <el-table-column label="计划名称" align="center" prop="planName" />
      <el-table-column
        label="保养时间"
        align="center"
        prop="maintenTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="保养人" align="center" prop="nickname" width="120px" />
      <el-table-column label="状态" align="center" prop="status" width="100px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MAINTEN_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:dv-mainten-record:update']"
            v-if="scope.row.status === MesDvMaintenRecordStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:dv-mainten-record:delete']"
            v-if="scope.row.status === MesDvMaintenRecordStatusEnum.PREPARE"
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
  <MaintenRecordForm ref="formRef" @success="handleRefresh" />
</template>
