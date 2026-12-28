<script lang="ts" setup>
import { getProductSalesPage } from '@/api/mes/wm/product-sales'
import { DICT_TYPE } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import { ProductSalesForm } from '@/views/mes/wm/product-sales/components'

defineOptions({ name: 'ClientProductSalesList' })

const props = defineProps<{
  clientId: number
}>()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  clientId: undefined as number | undefined
})

/** 刷新列表 */
async function handleRefresh() {
  if (!queryParams.clientId) {
    return
  }
  loading.value = true
  try {
    const data = await getProductSalesPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof ProductSalesForm>>()
/** 查看详情 */
function handleDetail(id: number) {
  formRef.value?.open('detail', id)
}

watch(
  () => props.clientId,
  (val) => {
    queryParams.clientId = val
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 客户详情-销售记录 tab（复用 getProductSalesPage 分页接口） -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="出库单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="出库单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="销售订单编号" align="center" prop="salesOrderCode" min-width="120" />
      <ElTableColumn
        label="出库日期"
        align="center"
        prop="salesDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_PRODUCT_SALES_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />

    <!-- 销售出库单详情弹窗 -->
    <ProductSalesForm ref="formRef" />
  </div>
</template>
