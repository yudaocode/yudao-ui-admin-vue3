<!-- 设备点检记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesDvCheckRecordPageReqVO, MesDvCheckRecordRespVO } from '@/api/mes/dv/check-record'

import { deleteCheckRecord, exportCheckRecord, getCheckRecordPage } from '@/api/mes/dv/check-record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter } from '@/utils/date'
import { DvCheckPlanSelect } from '@/views/mes/dv/checkplan/components'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import { MesDvCheckRecordStatusEnum } from '@/views/mes/utils/constants'
import { UserSelectV2 } from '@/views/system/user/components'

import CheckRecordForm from './modules/form.vue'

defineOptions({ name: 'MesDvCheckRecord' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesDvCheckRecordRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesDvCheckRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: undefined,
  machineryId: undefined,
  userId: undefined,
  status: undefined,
  checkTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CheckRecordForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCheckRecordPage(queryParams)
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

/** 新增、编辑或查看设备点检记录 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除设备点检记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteCheckRecord(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出设备点检记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportCheckRecord(queryParams)
    download.excel(data, '设备点检记录.xls')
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
      <el-form-item label="点检计划" prop="planId">
        <DvCheckPlanSelect v-model="queryParams.planId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="设备" prop="machineryId">
        <DvMachinerySelect v-model="queryParams.machineryId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="点检人" prop="userId">
        <UserSelectV2 v-model="queryParams.userId" placeholder="请选择点检人" class="!w-240px" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_CHECK_RECORD_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="点检时间" prop="checkTime">
        <el-date-picker
          v-model="queryParams.checkTime"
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
          v-hasPermi="['mes:dv-check-record:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:dv-check-record:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="设备编码" align="center" prop="machineryCode" min-width="140">
        <template #default="scope">
          <el-button
            v-hasPermi="['mes:dv-check-record:query']"
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
          >
            {{ scope.row.machineryCode }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="设备名称" align="center" prop="machineryName" min-width="120" />
      <el-table-column label="品牌" align="center" prop="machineryBrand" />
      <el-table-column
        label="规格型号"
        align="center"
        prop="machinerySpecification"
        min-width="120"
      />
      <el-table-column label="计划编码" align="center" prop="planCode" min-width="120" />
      <el-table-column label="计划名称" align="center" prop="planName" min-width="120" />
      <el-table-column
        label="点检时间"
        align="center"
        prop="checkTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="点检人" align="center" prop="nickname" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_CHECK_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:dv-check-record:update']"
            v-if="scope.row.status === MesDvCheckRecordStatusEnum.DRAFT"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:dv-check-record:delete']"
            v-if="scope.row.status === MesDvCheckRecordStatusEnum.DRAFT"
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
  <CheckRecordForm ref="formRef" @success="handleRefresh" />
</template>
