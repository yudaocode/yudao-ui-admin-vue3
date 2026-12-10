<!-- 外协收货明细列表（展开行内嵌子组件） -->
<script lang="ts" setup>
import type { MesWmOutsourceReceiptDetailRespVO } from '@/api/mes/wm/outsource-receipt/detail'

import {
  deleteOutsourceReceiptDetail,
  getOutsourceReceiptDetailListByLineId
} from '@/api/mes/wm/outsource-receipt/detail'

defineOptions({ name: 'OutsourceReceiptDetailList' })

const props = defineProps<{
  receiptId: number
  lineId: number
  itemId: number
  formType: string
}>()

const emit = defineEmits<{ 'edit-detail': [detailId?: number] }>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock')

const loading = ref(false)
const list = ref<MesWmOutsourceReceiptDetailRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getOutsourceReceiptDetailListByLineId(props.lineId)
  } finally {
    loading.value = false
  }
}

defineExpose({ handleRefresh })

/** 删除收货明细 */
async function handleDelete(detailId: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOutsourceReceiptDetail(detailId)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化：延迟加载，展开时才触发 */
onMounted(handleRefresh)
</script>

<template>
  <div class="pl-60px pr-20px py-10px">
    <el-button
      v-if="isUpdate || isStock"
      type="primary"
      plain
      size="small"
      @click="emit('edit-detail', undefined)"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加明细
    </el-button>
    <el-table v-loading="loading" :data="list" border size="small">
      <el-table-column label="仓库名称" align="center" prop="warehouseName" min-width="100" />
      <el-table-column label="库区名称" align="center" prop="locationName" min-width="100" />
      <el-table-column label="库位名称" align="center" prop="areaName" min-width="100" />
      <el-table-column label="数量" align="center" prop="quantity" width="100" />
      <el-table-column
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="120"
        fixed="right"
      >
        <template #default="scope">
          <el-button link type="primary" @click="emit('edit-detail', scope.row.id)">
            编辑
          </el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
