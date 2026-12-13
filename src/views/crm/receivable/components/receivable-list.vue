<!-- 客户、合同详情下的回款列表 -->
<script lang="ts" setup>
import type { CrmReceivablePageReqVO, CrmReceivableRespVO } from '@/api/crm/receivable'
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { deleteReceivable, getReceivablePageByCustomer } from '@/api/crm/receivable'
import { erpPriceTableColumnFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'

import ReceivableForm from './form.vue'

defineOptions({ name: 'CrmReceivableList' })
const props = defineProps<{
  customerId?: number // 客户编号
  contractId?: number // 合同编号
}>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivableRespVO[]>([])
const queryParams = reactive<CrmReceivablePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  customerId: undefined,
  contractId: undefined
})
const formRef = ref<InstanceType<typeof ReceivableForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    if (props.customerId && !props.contractId) {
      queryParams.customerId = props.customerId
    } else if (props.customerId && props.contractId) {
      // 合同下的回款也带上客户编号，因为数据权限基于客户
      queryParams.customerId = props.customerId
      queryParams.contractId = props.contractId
    }
    const data = await getReceivablePageByCustomer(queryParams)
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

/** 新增或编辑回款，预填当前客户和合同 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id, {
    customerId: props.customerId,
    contractId: props.contractId
  })
}

/** 删除回款 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteReceivable(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 从回款计划创建回款 */
function createReceivable(planData: any) {
  const data = planData as unknown as CrmReceivablePlanRespVO
  formRef.value?.open('create', undefined, data)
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

defineExpose({ createReceivable })
</script>

<template>
  <!-- 操作栏 -->
  <el-row justify="end">
    <el-button @click="handleForm('create')">
      <Icon class="mr-5px" icon="icon-park:income-one" />
      创建回款
    </el-button>
  </el-row>

  <!-- 列表 -->
  <ContentWrap class="mt-10px">
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column align="center" label="回款编号" prop="no" />
      <el-table-column align="center" label="客户" prop="customerName" />
      <el-table-column align="center" label="合同" prop="contract.no" />
      <el-table-column
        :formatter="dateColumnFormatter"
        align="center"
        label="回款日期"
        prop="returnTime"
        width="150px"
      />
      <el-table-column align="center" label="回款方式" prop="returnType" width="130px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE" :value="scope.row.returnType" />
        </template>
      </el-table-column>
      <el-table-column
        align="center"
        label="回款金额(元)"
        prop="price"
        :formatter="erpPriceTableColumnFormatter"
      />
      <el-table-column align="center" label="负责人" prop="ownerUserName" />
      <el-table-column align="center" label="备注" prop="remark" />
      <el-table-column align="center" fixed="right" label="操作" width="130px">
        <template #default="scope">
          <el-button
            v-hasPermi="['crm:receivable:update']"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['crm:receivable:delete']"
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
  <ReceivableForm ref="formRef" @success="handleRefresh" />
</template>
