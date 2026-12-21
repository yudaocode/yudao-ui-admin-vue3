<!-- 生产退料单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmReturnIssuePageReqVO, MesWmReturnIssueRespVO } from '@/api/mes/wm/return-issue'

import {
  cancelReturnIssue,
  deleteReturnIssue,
  exportReturnIssue,
  getReturnIssuePage
} from '@/api/mes/wm/return-issue'
import { DICT_TYPE, MesWmReturnIssueStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'

import ReturnIssueForm from './modules/form.vue'

defineOptions({ name: 'MesWmReturnIssue' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmReturnIssueRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmReturnIssuePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  workOrderId: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ReturnIssueForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReturnIssuePage(queryParams)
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

/** 新增、编辑或查看生产退料单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消生产退料单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该生产退料单？取消后不可恢复。')
  } catch {
    return
  }
  await cancelReturnIssue(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 删除生产退料单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteReturnIssue(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出生产退料单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportReturnIssue(queryParams)
    download.excel(data, '生产退料单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】生产领料、生产退料、物料消耗"
    url="https://doc.iocoder.cn/mes/wm/issue-return/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="退料单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入退料单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="退料单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入退料单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="生产工单" prop="workOrderId">
        <ProWorkOrderSelect v-model="queryParams.workOrderId" clearable class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="退料类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择退料类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_RETURN_ISSUE_TYPE)"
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
          v-hasPermi="['mes:wm-return-issue:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-return-issue:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="退料单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="退料单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="退料类型" align="center" prop="type" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_RETURN_ISSUE_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="生产工单" align="center" prop="workOrderCode" min-width="140" />
      <ElTableColumn label="工作站" align="center" prop="workstationName" min-width="120" />
      <ElTableColumn
        label="退料日期"
        align="center"
        prop="returnDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_RETURN_ISSUE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-return-issue:update']"
            v-if="scope.row.status === MesWmReturnIssueStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-return-issue:delete']"
            v-if="scope.row.status === MesWmReturnIssueStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 待检验：执行质检（提示去质检模块操作） -->
          <ElButton
            link
            type="warning"
            v-if="scope.row.status === MesWmReturnIssueStatusEnum.CONFIRMED"
            @click="message.alert('请前往【质量管理 - 退货检验（RQC）】中进行退料检验操作')"
          >
            执行质检
          </ElButton>
          <!-- 待上架：执行上架 -->
          <ElButton
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-return-issue:update']"
            v-if="scope.row.status === MesWmReturnIssueStatusEnum.APPROVING"
          >
            执行上架
          </ElButton>
          <!-- 待执行退料：执行退料 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-return-issue:finish']"
            v-if="scope.row.status === MesWmReturnIssueStatusEnum.APPROVED"
          >
            执行退料
          </ElButton>
          <!-- 待检验、待上架、待执行退料：取消 -->
          <ElButton
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-return-issue:update']"
            v-if="
              [
                MesWmReturnIssueStatusEnum.CONFIRMED,
                MesWmReturnIssueStatusEnum.APPROVING,
                MesWmReturnIssueStatusEnum.APPROVED
              ].includes(scope.row.status)
            "
          >
            取消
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
  <ReturnIssueForm ref="formRef" @success="handleRefresh" />
</template>
