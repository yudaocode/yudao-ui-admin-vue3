<!-- 转移单上架明细列表（展开行内嵌子组件） -->
<script lang="ts" setup>
import type { MesWmTransferDetailRespVO } from '@/api/mes/wm/transfer/detail'

import { deleteTransferDetail, getTransferDetailListByLineId } from '@/api/mes/wm/transfer/detail'

defineOptions({ name: 'TransferDetailList' })
const emit = defineEmits<{ 'edit-detail': [detailId: number] }>()

const props = defineProps<{
  transferId: number
  lineId: number
  itemId: number
  lineQuantity?: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isStock = computed(() => props.formType === 'stock') // 是否为上架模式
const loading = ref(false)
const list = ref<MesWmTransferDetailRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getTransferDetailListByLineId(props.lineId)
  } finally {
    loading.value = false
  }
}

/** 删除调拨明细 */
async function handleDelete(detailId: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTransferDetail(detailId)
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
      <ElTableColumn label="移入仓库" align="center" prop="toWarehouseName" min-width="100" />
      <ElTableColumn label="移入库区" align="center" prop="toLocationName" min-width="100" />
      <ElTableColumn label="移入库位" align="center" prop="toAreaName" min-width="100" />
      <ElTableColumn label="数量" align="center" prop="quantity" width="100" />
      <ElTableColumn v-if="isStock" label="操作" align="center" width="120" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="emit('edit-detail', scope.row.id)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </div>
</template>
