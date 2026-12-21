<!-- 待审核回款 -->
<script lang="ts" setup>
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

import { getReceivablePage } from '@/api/crm/receivable'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'

import { AUDIT_STATUS } from './common'

defineOptions({ name: 'CrmReceivableAuditList' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivableRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  auditStatus: 10
})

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

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 查看审批 */
function handleProcessDetail(row: CrmReceivableRespVO) {
  push({ name: 'BpmProcessInstanceDetail', query: { id: row.processInstanceId } })
}

/** 打开回款详情 */
function handleDetail(id: number) {
  push({ name: 'CrmReceivableDetail', params: { id } })
}

/** 打开客户详情 */
function handleCustomerDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 打开合同详情 */
function handleContractDetail(id: number) {
  push({ name: 'CrmContractDetail', params: { id } })
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="pb-5 text-xl"> 待审核回款 </div>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="合同状态" prop="auditStatus">
        <ElSelect
          v-model="queryParams.auditStatus"
          class="!w-240px"
          placeholder="状态"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in AUDIT_STATUS"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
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
            v-hasPermi="['crm:receivable:update']"
            link
            type="primary"
            @click="handleProcessDetail(scope.row)"
          >
            查看审批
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
</template>
