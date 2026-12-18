<script lang="ts" setup>
import { getItemReceiptLinePage } from '@/api/mes/wm/item-receipt/line'
import { MdItemForm } from '@/views/mes/md/item/components'

defineOptions({ name: 'VendorItemReceiptLineList' })

const props = defineProps<{
  vendorId: number
}>()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  vendorId: undefined as number | undefined
})

/** 刷新列表 */
async function handleRefresh() {
  if (!queryParams.vendorId) {
    return
  }
  loading.value = true
  try {
    const data = await getItemReceiptLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const itemFormRef = ref<InstanceType<typeof MdItemForm>>()
/** 查看物料详情 */
function handleViewItem(itemId: number) {
  itemFormRef.value?.open('detail', itemId)
}

/** 监听 vendorId 变化，自动加载 */
watch(
  () => props.vendorId,
  (val) => {
    queryParams.vendorId = val
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 供应商详情-物料清单 tab（复用 getItemReceiptLinePage 分页接口） -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="物料编码" align="center" prop="itemCode" width="140">
        <template #default="scope">
          <el-button link type="primary" @click="handleViewItem(scope.row.itemId)">
            {{ scope.row.itemCode }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="物料名称" align="center" prop="itemName" />
      <el-table-column label="规格型号" align="center" prop="specification" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" />
      <el-table-column label="入库数量" align="center" prop="receivedQuantity" />
      <el-table-column label="批次号" align="center" prop="batchCode" />
    </el-table>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />

    <!-- 物料详情弹窗 -->
    <MdItemForm ref="itemFormRef" />
  </div>
</template>
