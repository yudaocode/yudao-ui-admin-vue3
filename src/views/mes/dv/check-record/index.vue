<!-- 设备点检记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesDvCheckRecordPageReqVO, MesDvCheckRecordRespVO } from '@/api/mes/dv/check-record'

import { deleteCheckRecord, exportCheckRecord, getCheckRecordPage } from '@/api/mes/dv/check-record'
import { DICT_TYPE, MesDvCheckRecordStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DvCheckPlanSelect } from '@/views/mes/dv/checkplan/components'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import { UserDialogSelect } from '@/views/system/user/components'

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
  } catch {
    return
  }
  // 发起删除
  await deleteCheckRecord(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出设备点检记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCheckRecord(queryParams)
    download.excel(data, '设备点检记录.xls')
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
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="90px"
    >
      <ElFormItem label="点检计划" prop="planId">
        <DvCheckPlanSelect v-model="queryParams.planId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="设备" prop="machineryId">
        <DvMachinerySelect v-model="queryParams.machineryId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="点检人" prop="userId">
        <UserDialogSelect
          v-model="queryParams.userId"
          placeholder="请选择点检人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_CHECK_RECORD_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="点检时间" prop="checkTime">
        <ElDatePicker
          v-model="queryParams.checkTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:dv-check-record:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:dv-check-record:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="设备编码" align="center" prop="machineryCode" min-width="140">
        <template #default="scope">
          <ElButton
            v-hasPermi="['mes:dv-check-record:query']"
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
          >
            {{ scope.row.machineryCode }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="设备名称" align="center" prop="machineryName" min-width="120" />
      <ElTableColumn label="品牌" align="center" prop="machineryBrand" />
      <ElTableColumn
        label="规格型号"
        align="center"
        prop="machinerySpecification"
        min-width="120"
      />
      <ElTableColumn label="计划编码" align="center" prop="planCode" min-width="120" />
      <ElTableColumn label="计划名称" align="center" prop="planName" min-width="120" />
      <ElTableColumn
        label="点检时间"
        align="center"
        prop="checkTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="点检人" align="center" prop="nickname" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_CHECK_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:dv-check-record:update']"
            v-if="scope.row.status === MesDvCheckRecordStatusEnum.DRAFT"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:dv-check-record:delete']"
            v-if="scope.row.status === MesDvCheckRecordStatusEnum.DRAFT"
          >
            删除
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

  <!-- 表单弹窗 -->
  <CheckRecordForm ref="formRef" @success="handleRefresh" />
</template>
