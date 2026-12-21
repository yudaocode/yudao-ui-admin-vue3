<!-- 领料出库单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmProductIssuePageReqVO,
  MesWmProductIssueRespVO
} from '@/api/mes/wm/product-issue'

import {
  cancelProductIssue,
  deleteProductIssue,
  exportProductIssue,
  getProductIssuePage,
  submitProductIssue
} from '@/api/mes/wm/product-issue'
import { DICT_TYPE, MesWmProductIssueStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import ProductIssueForm from './modules/form.vue'

defineOptions({ name: 'MesWmProductIssue' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmProductIssueRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmProductIssuePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  status: undefined,
  issueDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ProductIssueForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductIssuePage(queryParams)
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

/** 新增、编辑或查看领料出库单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消领料出库单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该领料出库单？取消后不可恢复。')
  } catch {
    return
  }
  await cancelProductIssue(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 提交领料出库单 */
async function handleSubmit(id: number) {
  try {
    await message.confirm('确认提交该领料出库单？提交后将不能修改。')
  } catch {
    return
  }
  await submitProductIssue(id)
  message.success('提交成功')
  await handleRefresh()
}

/** 删除领料出库单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProductIssue(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出领料出库单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportProductIssue(queryParams)
    download.excel(data, '领料出库单.xls')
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
      <ElFormItem label="领料单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入领料单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="领料单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入领料单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="领料日期" prop="issueDate">
        <ElDatePicker
          v-model="queryParams.issueDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_PRODUCT_ISSUE_STATUS)"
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
          v-hasPermi="['mes:wm-product-issue:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-product-issue:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="领料单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="领料单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="生产工单" align="center" prop="workOrderCode" min-width="140" />
      <ElTableColumn label="工作站" align="center" prop="workstationName" min-width="120" />
      <ElTableColumn label="客户编号" align="center" prop="clientCode" min-width="120" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" min-width="120" />
      <ElTableColumn
        label="需求时间"
        align="center"
        prop="requiredTime"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_PRODUCT_ISSUE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:update']"
            v-if="scope.row.status === MesWmProductIssueStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="warning"
            @click="handleSubmit(scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:update']"
            v-if="scope.row.status === MesWmProductIssueStatusEnum.PREPARE"
          >
            提交
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:delete']"
            v-if="scope.row.status === MesWmProductIssueStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 待拣货：执行拣货 -->
          <ElButton
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:update']"
            v-if="scope.row.status === MesWmProductIssueStatusEnum.APPROVING"
          >
            执行拣货
          </ElButton>
          <!-- 待执行领出：完成 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:finish']"
            v-if="scope.row.status === MesWmProductIssueStatusEnum.APPROVED"
          >
            完成
          </ElButton>
          <!-- 待拣货、待执行领出：取消 -->
          <ElButton
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-product-issue:update']"
            v-if="
              [
                MesWmProductIssueStatusEnum.APPROVING,
                MesWmProductIssueStatusEnum.APPROVED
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
  <ProductIssueForm ref="formRef" @success="handleRefresh" />
</template>
