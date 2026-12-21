<!-- 盘点方案列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmStockTakingPlanPageReqVO,
  MesWmStockTakingPlanRespVO
} from '@/api/mes/wm/stocktaking/plan'

import {
  deleteStockTakingPlan,
  exportStockTakingPlan,
  getStockTakingPlanPage,
  updateStockTakingPlanStatus
} from '@/api/mes/wm/stocktaking/plan'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import StockTakingPlanForm from './modules/form.vue'

defineOptions({ name: 'MesWmStockTakingPlan' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmStockTakingPlanRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmStockTakingPlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof StockTakingPlanForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStockTakingPlanPage(queryParams)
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

/** 新增、编辑或查看盘点方案 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 修改盘点方案状态 */
async function handleStatusChange(row: MesWmStockTakingPlanRespVO) {
  const newStatus =
    row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  const text = newStatus === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}”${row.name}”盘点方案吗？`)
    await updateStockTakingPlanStatus(row.id, newStatus)
  } catch {
    await handleRefresh()
    return
  }
  message.success(`${text}成功`)
  await handleRefresh()
}

/** 删除盘点方案 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteStockTakingPlan(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出盘点方案 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportStockTakingPlan(queryParams)
    download.excel(data, '盘点方案.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】库存盘点" url="https://doc.iocoder.cn/mes/wm/stocktaking/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="100px"
      class="-mb-15px"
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
      <ElFormItem label="盘点类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择盘点类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_STOCK_TAKING_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" />重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-stock-taking-plan:create']"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-stock-taking-plan:export']"
        >
          <Icon icon="ep:download" />导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="方案编码" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="方案名称" align="center" prop="name" min-width="160" />
      <ElTableColumn label="盘点类型" align="center" prop="type" min-width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_STOCK_TAKING_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="开始时间"
        align="center"
        prop="startTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="结束时间"
        align="center"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="是否盲盘" align="center" prop="blindFlag" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.blindFlag" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否冻结库存" align="center" prop="frozen" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.frozen" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="120">
        <template #default="scope">
          <ElSwitch
            :model-value="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="loading"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <ElTooltip
            :disabled="scope.row.status === CommonStatusEnum.DISABLE"
            content="仅关闭状态，才可以操作"
            placement="top"
          >
            <span class="inline-block cursor-not-allowed">
              <ElButton
                link
                type="primary"
                @click="handleForm('update', scope.row.id)"
                v-hasPermi="['mes:wm-stock-taking-plan:update']"
                :disabled="scope.row.status !== CommonStatusEnum.DISABLE"
              >
                编辑
              </ElButton>
            </span>
          </ElTooltip>
          <ElTooltip
            :disabled="scope.row.status === CommonStatusEnum.DISABLE"
            content="仅关闭状态，才可以操作"
            placement="top"
          >
            <span class="inline-block cursor-not-allowed ml-10px">
              <ElButton
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:wm-stock-taking-plan:delete']"
                :disabled="scope.row.status !== CommonStatusEnum.DISABLE"
              >
                删除
              </ElButton>
            </span>
          </ElTooltip>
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
  <StockTakingPlanForm ref="formRef" @success="handleRefresh" />
</template>
