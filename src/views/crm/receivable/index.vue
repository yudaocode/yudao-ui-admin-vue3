<!-- 回款列表页 -->
<script lang="ts" setup>
import type { FormInstance, TabsPaneContext } from 'element-plus'

import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { CrmReceivablePageReqVO, CrmReceivableRespVO } from '@/api/crm/receivable'

import { getSimpleCustomerList } from '@/api/crm/customer'
import {
  deleteReceivable,
  exportReceivable,
  getReceivablePage,
  submitReceivable
} from '@/api/crm/receivable'
import { yuanFormatter } from '@/utils'
import { CrmAuditStatusEnum, DICT_TYPE } from '@/utils/constants'
import download from '@/utils/download'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'

import { ReceivableForm } from './components'

defineOptions({ name: 'CrmReceivable' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivableRespVO[]>([])
const queryParams = reactive<CrmReceivablePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sceneType: 1, // 默认和 activeName 相等
  no: undefined,
  customerId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const activeName = ref('1') // 场景 tab
const customerList = ref<CrmCustomerRespVO[]>([])
const formRef = ref<InstanceType<typeof ReceivableForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReceivablePage(queryParams)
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

/** 切换场景 tab */
function handleTabClick(tab: TabsPaneContext) {
  if (tab.paneName === undefined) {
    return
  }
  queryParams.sceneType = Number(tab.paneName)
  handleQuery()
}

/** 新增或编辑回款 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看回款详情 */
function handleDetail(id: number) {
  push({ name: 'CrmReceivableDetail', params: { id } })
}

/** 查看客户详情 */
function handleCustomerDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 查看合同详情 */
function handleContractDetail(id: number) {
  push({ name: 'CrmContractDetail', params: { id } })
}

/** 删除回款 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteReceivable(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出回款 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportReceivable(queryParams)
    download.excel(data, '回款.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 提交回款审批 */
async function handleSubmit(row: CrmReceivableRespVO) {
  try {
    await message.confirm(`您确定提交编号为【${row.no}】的回款审核吗？`)
  } catch {
    return
  }
  await submitReceivable(row.id)
  message.success('提交审核成功！')
  await handleRefresh()
}

/** 查看审批 */
function handleProcessDetail(row: CrmReceivableRespVO) {
  push({ name: 'BpmProcessInstanceDetail', query: { id: row.processInstanceId } })
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载客户选项
  customerList.value = await getSimpleCustomerList()
})
</script>

<template>
  <DocAlert title="【回款】回款管理、回款计划" url="https://doc.iocoder.cn/crm/receivable/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="回款编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入回款编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="客户名称" prop="customerId">
        <ElSelect
          v-model="queryParams.customerId"
          class="!w-240px"
          placeholder="请选择客户"
          @keyup.enter="handleQuery"
        >
          <ElOption
            v-for="item in customerList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['crm:receivable:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['crm:receivable:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeName" @tab-click="handleTabClick">
      <ElTabPane label="我负责的" name="1" />
      <ElTabPane label="我参与的" name="2" />
      <ElTabPane label="下属负责的" name="3" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" fixed="left" label="回款编号" prop="no" width="180">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.no }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户名称" prop="customerName" width="120">
        <template #default="scope">
          <ElLink
            :underline="false"
            type="primary"
            @click="handleCustomerDetail(scope.row.customerId)"
          >
            {{ scope.row.customerName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="合同编号" prop="contractNo" width="180">
        <template #default="scope">
          <ElLink
            :underline="false"
            type="primary"
            @click="handleContractDetail(scope.row.contractId)"
          >
            {{ scope.row.contract.no }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="回款日期"
        prop="returnTime"
        width="150px"
      />
      <ElTableColumn
        align="center"
        label="回款金额(元)"
        prop="price"
        width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn align="center" label="回款方式" prop="returnType" width="130px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE" :value="scope.row.returnType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="备注" prop="remark" width="200" />
      <ElTableColumn
        align="center"
        label="合同金额（元）"
        prop="contract.totalPrice"
        width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn align="center" label="负责人" prop="ownerUserName" width="120" />
      <ElTableColumn align="center" label="所属部门" prop="ownerUserDeptName" width="100px" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="更新时间"
        prop="updateTime"
        width="180px"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <ElTableColumn align="center" label="创建人" prop="creatorName" width="120" />
      <ElTableColumn align="center" fixed="right" label="回款状态" prop="auditStatus" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_AUDIT_STATUS" :value="scope.row.auditStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="180px">
        <template #default="scope">
          <ElButton
            v-if="scope.row.auditStatus === CrmAuditStatusEnum.DRAFT"
            v-hasPermi="['crm:receivable:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="scope.row.auditStatus === CrmAuditStatusEnum.DRAFT"
            v-hasPermi="['crm:receivable:update']"
            link
            type="primary"
            @click="handleSubmit(scope.row)"
          >
            提交审核
          </ElButton>
          <ElButton
            v-else
            v-hasPermi="['crm:receivable:update']"
            link
            type="primary"
            @click="handleProcessDetail(scope.row)"
          >
            查看审批
          </ElButton>
          <ElButton
            v-hasPermi="['crm:receivable:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ReceivableForm ref="formRef" @success="handleRefresh" />
</template>
