<!-- 领料出库拣货明细列表（展开行内嵌子组件） -->
<script lang="ts" setup>
import type { MesWmProductIssueDetailRespVO } from '@/api/mes/wm/product-issue/detail'

import {
  deleteProductIssueDetail,
  getProductIssueDetailListByLineId
} from '@/api/mes/wm/product-issue/detail'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'

defineOptions({ name: 'ProductIssueDetailList' })

const props = defineProps<{
  issueId: number
  lineId: number
  itemId: number
  formType: string
}>()

const emit = defineEmits<{ 'edit-detail': [detailId?: number] }>()

const { t } = useI18n()
const message = useMessage()

const isStock = computed(() => props.formType === 'stock') // 是否为拣货模式

const loading = ref(false)
const list = ref<MesWmProductIssueDetailRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getProductIssueDetailListByLineId(props.lineId)
  } finally {
    loading.value = false
  }
}

/** 删除拣货明细 */
async function handleDelete(detailId: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProductIssueDetail(detailId)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)

defineExpose({ handleRefresh })
</script>

<template>
  <div class="pl-60px pr-20px py-10px">
    <ElTable v-loading="loading" :data="list" border size="small">
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn label="仓库名称" align="center" prop="warehouseName" min-width="100" />
      <ElTableColumn label="库区名称" align="center" prop="locationName" min-width="100" />
      <ElTableColumn label="库位名称" align="center" prop="areaName" min-width="100" />
      <ElTableColumn label="数量" align="center" prop="quantity" width="100" />
      <ElTableColumn v-if="isStock" label="操作" align="center" width="190" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="emit('edit-detail', scope.row.id)"> 编辑 </ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
          <!-- 标签打印：按拣货的批次打印，无批次时不显示 -->
          <PrinterLabel
            v-if="scope.row.batchId"
            :bizId="scope.row.batchId"
            :bizCode="scope.row.batchCode"
            :bizType="BarcodeBizTypeEnum.BATCH"
          />
        </template>
      </ElTableColumn>
    </ElTable>
  </div>
</template>
