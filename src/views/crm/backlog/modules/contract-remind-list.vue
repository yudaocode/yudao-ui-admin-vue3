<!-- 即将到期的合同 -->
<script lang="ts" setup>
import type { CrmContractPageReqVO, CrmContractRespVO } from '@/api/crm/contract'

import { getContractPage } from '@/api/crm/contract'
import { formatYuan, yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'

import { CONTRACT_EXPIRY_TYPE } from './common'

defineOptions({ name: 'EndContract' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmContractRespVO[]>([])
const queryParams = reactive<CrmContractPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sceneType: 1, // 自己负责的
  expiryType: 1
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getContractPage(queryParams)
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
function handleProcessDetail(row: CrmContractRespVO) {
  push({ name: 'BpmProcessInstanceDetail', query: { id: row.processInstanceId } })
}

/** 打开合同详情 */
function handleDetail(id: number) {
  push({ name: 'CrmContractDetail', params: { id } })
}

/** 打开客户详情 */
function handleCustomerDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 打开联系人详情 */
function handleContactDetail(id: number) {
  push({ name: 'CrmContactDetail', params: { id } })
}

/** 打开商机详情 */
function handleBusinessDetail(id: number) {
  push({ name: 'CrmBusinessDetail', params: { id } })
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="pb-5 text-xl"> 即将到期的合同 </div>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="到期状态" prop="expiryType">
        <ElSelect
          v-model="queryParams.expiryType"
          class="!w-240px"
          placeholder="状态"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in CONTRACT_EXPIRY_TYPE"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" fixed="left" label="合同编号" prop="no" width="180" />
      <ElTableColumn align="center" fixed="left" label="合同名称" prop="name" width="160">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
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
      <ElTableColumn align="center" label="商机名称" prop="businessName" width="130">
        <template #default="scope">
          <ElLink
            :underline="false"
            type="primary"
            @click="handleBusinessDetail(scope.row.businessId)"
          >
            {{ scope.row.businessName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="合同金额（元）"
        prop="totalPrice"
        width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        align="center"
        label="下单时间"
        prop="orderDate"
        width="120"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn
        align="center"
        label="合同开始时间"
        prop="startTime"
        width="120"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn
        align="center"
        label="合同结束时间"
        prop="endTime"
        width="120"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn align="center" label="客户签约人" prop="contactName" width="130">
        <template #default="scope">
          <ElLink
            :underline="false"
            type="primary"
            @click="handleContactDetail(scope.row.signContactId)"
          >
            {{ scope.row.signContactName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="公司签约人" prop="signUserName" width="130" />
      <ElTableColumn align="center" label="备注" prop="remark" width="200" />
      <ElTableColumn
        align="center"
        label="已回款金额（元）"
        prop="totalReceivablePrice"
        width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        align="center"
        label="未回款金额（元）"
        prop="totalReceivablePrice"
        width="140"
        :formatter="yuanFormatter"
      >
        <template #default="scope">
          {{ formatYuan(scope.row.totalPrice - scope.row.totalReceivablePrice) }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="最后跟进时间"
        prop="contactLastTime"
        width="180px"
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
      <ElTableColumn align="center" fixed="right" label="合同状态" prop="auditStatus" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_AUDIT_STATUS" :value="scope.row.auditStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn fixed="right" label="操作" width="90">
        <template #default="scope">
          <ElButton
            link
            v-hasPermi="['crm:contract:update']"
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
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
