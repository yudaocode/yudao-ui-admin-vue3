<!-- SN 码明细详情页 -->
<script lang="ts" setup>
import type { MesWmSnGroupRespVO, MesWmSnRespVO } from '@/api/mes/wm/sn'

import { getSnListByUuid } from '@/api/mes/wm/sn'
import { dateTimeColumnFormatter } from '@/utils/date'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

defineOptions({ name: 'WmSnDetailDialog' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailGroup = ref<MesWmSnGroupRespVO>()
const detailList = ref<MesWmSnRespVO[]>([])
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 查看 SN 码明细 */
async function open(row: MesWmSnGroupRespVO) {
  if (!row.uuid) {
    return
  }
  dialogVisible.value = true
  detailGroup.value = row
  detailLoading.value = true
  try {
    detailList.value = await getSnListByUuid(row.uuid)
  } finally {
    detailLoading.value = false
  }
}

/** 查看 SN 码条码 */
async function handleBarcode(row: MesWmSnRespVO) {
  if (!row.id) {
    return
  }
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.SN,
    row.code,
    row.itemName
  )
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="SN 码明细" width="1000px">
    <el-descriptions :column="3" border class="mb-20px">
      <el-descriptions-item label="物料编码">{{
        detailGroup?.itemCode || '-'
      }}</el-descriptions-item>
      <el-descriptions-item label="物料名称">{{
        detailGroup?.itemName || '-'
      }}</el-descriptions-item>
      <el-descriptions-item label="批次号">{{
        detailGroup?.batchCode || '-'
      }}</el-descriptions-item>
    </el-descriptions>
    <el-table v-loading="detailLoading" :data="detailList" stripe max-height="520">
      <el-table-column label="SN 码" align="center" prop="code" min-width="180" />
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="150" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitName" min-width="80" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column
        label="生成时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:wm-sn:query']"
          >
            条码
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </Dialog>

  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
