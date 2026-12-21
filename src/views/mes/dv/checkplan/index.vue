<!-- 点检保养方案列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesDvCheckPlanPageReqVO, MesDvCheckPlanRespVO } from '@/api/mes/dv/check-plan'

import {
  deleteCheckPlan,
  disableCheckPlan,
  enableCheckPlan,
  exportCheckPlan,
  getCheckPlanPage
} from '@/api/mes/dv/check-plan'
import { DICT_TYPE, MesDvCheckPlanStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'

import CheckPlanForm from './modules/form.vue'

defineOptions({ name: 'MesDvCheckPlan' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesDvCheckPlanRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesDvCheckPlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof CheckPlanForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCheckPlanPage(queryParams)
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

/** 新增、编辑或查看点检保养方案 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除点检保养方案 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCheckPlan(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 启用点检保养方案 */
async function handleEnable(id: number) {
  try {
    await message.confirm('确认启用该点检保养方案？启用后将不可修改或删除。')
  } catch {
    return
  }
  // 发起启用
  await enableCheckPlan(id)
  message.success('启用成功')
  // 刷新列表
  await handleRefresh()
}

/** 停用点检保养方案 */
async function handleDisable(id: number) {
  try {
    await message.confirm('确认停用该点检保养方案？')
  } catch {
    return
  }
  // 发起停用
  await disableCheckPlan(id)
  message.success('停用成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出点检保养方案 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCheckPlan(queryParams)
    download.excel(data, '点检保养方案.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【设备】点检保养项目、点检保养方案"
    url="https://doc.iocoder.cn/mes/dv/check-plan/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <ElFormItem label="方案编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入方案编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="方案名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入方案名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="方案类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择方案类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_SUBJECT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <!-- TODO @芋艿：【后续在看】草稿、已确认、审批中、已审批、已完成、已取消； -->
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_CHECK_PLAN_STATUS)"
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
          v-hasPermi="['mes:dv-check-plan:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:dv-check-plan:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="方案编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="方案名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="方案类型" align="center" prop="type" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_SUBJECT_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="周期数量" align="center" prop="cycleCount" min-width="80" />
      <ElTableColumn label="周期类型" align="center" prop="cycleType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_CYCLE_TYPE" :value="scope.row.cycleType" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="开始日期"
        align="center"
        prop="startDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="结束日期"
        align="center"
        prop="endDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_CHECK_PLAN_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            v-if="scope.row.status === MesDvCheckPlanStatusEnum.PREPARE"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:dv-check-plan:update']"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="scope.row.status === MesDvCheckPlanStatusEnum.PREPARE"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:dv-check-plan:delete']"
          >
            删除
          </ElButton>
          <ElButton
            v-if="scope.row.status === MesDvCheckPlanStatusEnum.PREPARE"
            link
            type="success"
            @click="handleEnable(scope.row.id)"
            v-hasPermi="['mes:dv-check-plan:update']"
          >
            启用
          </ElButton>
          <ElButton
            v-if="scope.row.status === MesDvCheckPlanStatusEnum.ENABLED"
            link
            type="warning"
            @click="handleDisable(scope.row.id)"
            v-hasPermi="['mes:dv-check-plan:update']"
          >
            停用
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
  <CheckPlanForm ref="formRef" @success="handleRefresh" />
</template>
