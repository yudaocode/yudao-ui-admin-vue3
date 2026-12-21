<!-- 批次追溯结果列表（向前或向后追溯） -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '@/api/mes/wm/batch'

import { getBackwardBatchList, getForwardBatchList } from '@/api/mes/wm/batch'

defineOptions({ name: 'BatchTraceDetailList' })

const props = defineProps<{
  batchId?: number
  batchCode?: string
  direction: 'forward' | 'backward' // 追溯方向：forward=向前追溯，backward=向后追溯
}>()

const loading = ref(true)
const batchList = ref<MesWmBatchRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  if (!props.batchCode) {
    return
  }
  loading.value = true
  try {
    batchList.value =
      props.direction === 'forward'
        ? await getForwardBatchList(props.batchCode)
        : await getBackwardBatchList(props.batchCode)
  } finally {
    loading.value = false
  }
}

watch(
  () => props.batchCode,
  (val) => {
    if (val) {
      handleRefresh()
    }
  }
)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="app-container">
    <ElTable v-loading="loading" :data="batchList">
      <ElTableColumn label="生产工单号" width="150px" align="center" prop="workOrderCode" />
      <ElTableColumn label="批次编号" align="center" prop="code" />
      <ElTableColumn label="产品物料编码" align="center" prop="itemCode" />
      <ElTableColumn label="产品物料名称" align="center" prop="itemName" />
      <ElTableColumn label="规格型号" align="center" prop="itemSpecification" />
      <ElTableColumn label="单位" align="center" prop="unitName" />
    </ElTable>
  </div>
</template>
