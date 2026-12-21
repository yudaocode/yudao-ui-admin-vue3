<!-- 待回款提醒 -->
<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { getReceivablePlanPage } from '@/api/crm/receivable/plan'
import { formatYuan, yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'
import { ReceivableForm } from '@/views/crm/receivable/components'

import { RECEIVABLE_REMIND_TYPE } from './common'

defineOptions({ name: 'ReceivablePlanRemindList' })

const { push } = useRouter()

const receivableFormRef = ref<InstanceType<typeof ReceivableForm>>()
const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivablePlanRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  remindType: 1
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReceivablePlanPage(queryParams)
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

/** 创建回款 */
function handleCreateReceivable(row: CrmReceivablePlanRespVO) {
  receivableFormRef.value?.open(undefined, row)
}

/** 打开回款计划详情 */
function handleDetail(id: number) {
  push({ name: 'CrmReceivablePlanDetail', params: { id } })
}

/** 打开客户详情 */
function handleCustomerDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="pb-5 text-xl">待回款提醒</div>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="合同状态" prop="remindType">
        <ElSelect
          v-model="queryParams.remindType"
          class="!w-240px"
          placeholder="状态"
          @change="handleQuery"
        >
          <ElOption
            v-for="(option, index) in RECEIVABLE_REMIND_TYPE"
            :label="option.label"
            :value="option.value"
            :key="index"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn align="center" fixed="left" label="客户名称" prop="customerName" width="150">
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
      <ElTableColumn align="center" label="合同编号" prop="contractNo" width="200px" />
      <ElTableColumn align="center" label="期数" prop="period">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.period }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="计划回款金额（元）"
        prop="price"
        width="160"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="计划回款日期"
        prop="returnTime"
        width="180px"
      />
      <ElTableColumn align="center" label="提前几天提醒" prop="remindDays" width="150" />
      <ElTableColumn
        align="center"
        label="提醒日期"
        prop="remindTime"
        width="180px"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn align="center" label="回款方式" prop="returnType" width="130px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE" :value="scope.row.returnType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="备注" prop="remark" />
      <ElTableColumn label="负责人" prop="ownerUserName" width="120" />
      <ElTableColumn align="center" label="实际回款金额（元）" prop="receivable.price" width="160">
        <template #default="scope">
          <ElText v-if="scope.row.receivable">
            {{ formatYuan(scope.row.receivable.price) }}
          </ElText>
          <ElText v-else>{{ formatYuan(0) }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="实际回款日期"
        prop="receivable.returnTime"
        width="180px"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn align="center" label="实际回款金额（元）" prop="receivable.price" width="160">
        <template #default="scope">
          <ElText v-if="scope.row.receivable">
            {{ formatYuan(scope.row.price - scope.row.receivable.price) }}
          </ElText>
          <ElText v-else>{{ formatYuan(scope.row.price) }}</ElText>
        </template>
      </ElTableColumn>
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
      <ElTableColumn align="center" label="创建人" prop="creatorName" width="100px" />
      <ElTableColumn align="center" fixed="right" label="操作" width="180px">
        <template #default="scope">
          <ElButton
            v-hasPermi="['crm:receivable:create']"
            link
            type="success"
            @click="handleCreateReceivable(scope.row)"
            :disabled="!!scope.row.receivableId"
          >
            创建回款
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
  <ReceivableForm ref="receivableFormRef" @success="handleRefresh" />
</template>
