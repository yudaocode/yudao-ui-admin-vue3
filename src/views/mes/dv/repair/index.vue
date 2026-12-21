<!-- 维修工单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesDvRepairPageReqVO, MesDvRepairRespVO } from '@/api/mes/dv/repair'

import { deleteRepair, exportRepair, getRepairPage } from '@/api/mes/dv/repair'
import { DICT_TYPE, MesDvRepairStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'

import RepairForm from './modules/form.vue'

defineOptions({ name: 'MesDvRepair' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesDvRepairRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesDvRepairPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  machineryId: undefined,
  result: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof RepairForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRepairPage(queryParams)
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

/** 新增、编辑、查看、完成维修或验收维修工单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除维修工单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteRepair(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出维修工单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportRepair(queryParams)
    download.excel(data, '维修工单.xls')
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
      <ElFormItem label="维修单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入维修单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="维修单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入维修单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="设备" prop="machineryId">
        <DvMachinerySelect v-model="queryParams.machineryId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="维修结果" prop="result">
        <ElSelect
          v-model="queryParams.result"
          placeholder="请选择维修结果"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_REPAIR_RESULT)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status" width="100">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_REPAIR_STATUS)"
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
          v-hasPermi="['mes:dv-repair:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:dv-repair:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="维修单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton
            v-hasPermi="['mes:dv-repair:query']"
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
          >
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="维修单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="设备编码" align="center" prop="machineryCode" min-width="120" />
      <ElTableColumn label="设备名称" align="center" prop="machineryName" min-width="120" />
      <ElTableColumn
        label="报修日期"
        align="center"
        prop="requireDate"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="维修完成日期"
        align="center"
        prop="finishDate"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="验收日期"
        align="center"
        prop="confirmDate"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="维修结果" align="center" prop="result" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_REPAIR_RESULT" :value="scope.row.result" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="维修人员" align="center" prop="acceptedUserNickname" min-width="100" />
      <ElTableColumn label="验收人员" align="center" prop="confirmUserNickname" min-width="100" />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_REPAIR_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:dv-repair:update']"
            v-if="scope.row.status === MesDvRepairStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:dv-repair:delete']"
            v-if="scope.row.status === MesDvRepairStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 维修中：完成维修 -->
          <ElButton
            link
            type="success"
            @click="handleForm('confirm', scope.row.id)"
            v-hasPermi="['mes:dv-repair:update']"
            v-if="scope.row.status === MesDvRepairStatusEnum.CONFIRMED"
          >
            完成维修
          </ElButton>
          <!-- 待验收：验收 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:dv-repair:update']"
            v-if="scope.row.status === MesDvRepairStatusEnum.APPROVING"
          >
            验收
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
  <RepairForm ref="formRef" @success="handleRefresh" />
</template>
