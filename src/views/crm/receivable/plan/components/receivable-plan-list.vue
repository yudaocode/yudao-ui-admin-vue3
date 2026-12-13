<!-- 客户、合同详情下的回款计划列表 -->
<script lang="ts" setup>
import type {
  CrmReceivablePlanPageReqVO,
  CrmReceivablePlanRespVO
} from '@/api/crm/receivable/plan'

import {
  deleteReceivablePlan,
  getReceivablePlanPageByCustomer
} from '@/api/crm/receivable/plan'
import { erpPriceTableColumnFormatter } from '@/utils'
import { dateColumnFormatter } from '@/utils/date'

import ReceivablePlanForm from './form.vue'

defineOptions({ name: 'CrmReceivablePlanList' })
const props = defineProps<{
  customerId?: number // 客户编号
  contractId?: number // 合同编号
}>()
const emit = defineEmits<{ createReceivable: [row: CrmReceivablePlanRespVO] }>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivablePlanRespVO[]>([])
const queryParams = reactive<CrmReceivablePlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  customerId: undefined,
  contractId: undefined
})
const formRef = ref<InstanceType<typeof ReceivablePlanForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    if (props.customerId && !props.contractId) {
      queryParams.customerId = props.customerId
    } else if (props.customerId && props.contractId) {
      // 合同下的回款计划也带上客户编号，因为数据权限基于客户
      queryParams.customerId = props.customerId
      queryParams.contractId = props.contractId
    }
    const data = await getReceivablePlanPageByCustomer(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  // 置空参数，由 handleRefresh 按 props 重新设置
  queryParams.customerId = undefined
  queryParams.contractId = undefined
  handleRefresh()
}

/** 新增或编辑回款计划，预填当前客户和合同 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id, props.customerId, props.contractId)
}

/** 按回款计划创建回款，交给父组件打开回款表单 */
function handleCreateReceivable(row: CrmReceivablePlanRespVO) {
  emit('createReceivable', row)
}

/** 删除回款计划 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteReceivablePlan(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听 customerId + contractId，加载最新的列表 */
watch(
  () => [props.customerId, props.contractId],
  (newVal) => {
    // 保证至少客户编号有值
    if (!newVal[0]) {
      return
    }
    handleQuery()
  },
  { immediate: true, deep: true }
)
</script>

<template>
  <!-- 操作栏 -->
  <el-row justify="end">
    <el-button @click="handleForm('create')">
      <Icon class="mr-5px" icon="icon-park:income" />
      创建回款计划
    </el-button>
  </el-row>

  <!-- 列表 -->
  <ContentWrap class="mt-10px">
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column align="center" label="客户名称" prop="customerName" width="150px" />
      <el-table-column align="center" label="合同编号" prop="contractNo" width="200px" />
      <el-table-column align="center" label="期数" prop="period" />
      <el-table-column
        align="center"
        label="计划回款(元)"
        prop="price"
        width="120"
        :formatter="erpPriceTableColumnFormatter"
      />
      <el-table-column
        :formatter="dateColumnFormatter"
        align="center"
        label="计划回款日期"
        prop="returnTime"
        width="180px"
      />
      <el-table-column align="center" label="提前几天提醒" prop="remindDays" width="150" />
      <el-table-column
        :formatter="dateColumnFormatter"
        align="center"
        label="提醒日期"
        prop="remindTime"
        width="180px"
      />
      <el-table-column label="负责人" prop="ownerUserName" width="120" />
      <el-table-column align="center" label="备注" prop="remark" />
      <el-table-column align="center" fixed="right" label="操作" width="200px">
        <template #default="scope">
          <el-button
            v-hasPermi="['crm:receivable:create']"
            link
            type="primary"
            @click="handleCreateReceivable(scope.row)"
            :disabled="!!scope.row.receivableId"
          >
            创建回款
          </el-button>
          <el-button
            v-hasPermi="['crm:receivable-plan:update']"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['crm:receivable-plan:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ReceivablePlanForm ref="formRef" @success="handleRefresh" />
</template>
