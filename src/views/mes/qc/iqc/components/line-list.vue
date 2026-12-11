<!-- 来料检验单行子列表（只读） -->
<script lang="ts" setup>
import type { MesQcIqcLinePageReqVO, MesQcIqcLineRespVO } from '@/api/mes/qc/iqc/line'

import { getIqcLinePage } from '@/api/mes/qc/iqc/line'
import { DICT_TYPE } from '@/utils/dict'
import { DefectRecordInlineList } from '@/views/mes/qc/defect-record/components'
import { MesQcTypeEnum } from '@/views/mes/utils/constants'

defineOptions({ name: 'IqcLineList' })

const props = defineProps<{
  iqcId: number
  formType?: string // 表单类型：传递给缺陷记录弹窗
}>()

const loading = ref(false)
const list = ref<MesQcIqcLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcIqcLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  iqcId: undefined
})
const defectListRef = ref<InstanceType<typeof DefectRecordInlineList>>()

/** 打开缺陷记录弹窗 */
function openDefectDialog(row: MesQcIqcLineRespVO) {
  defectListRef.value?.open(MesQcTypeEnum.IQC, props.iqcId, row.id)
}

/** 刷新列表 */
async function handleRefresh() {
  if (!props.iqcId) {
    return
  }
  queryParams.iqcId = props.iqcId
  loading.value = true
  try {
    const data = await getIqcLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 监听 iqcId 变化，重新加载列表 */
watch(
  () => props.iqcId,
  () => {
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="检测项名称" align="center" prop="indicatorName" width="150" />
      <el-table-column label="检测项类型" align="center" prop="indicatorType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="scope.row.indicatorType" />
        </template>
      </el-table-column>
      <el-table-column label="检测工具" align="center" prop="tool" width="120" />
      <el-table-column label="检测要求" align="center" prop="checkMethod" min-width="180" />
      <el-table-column label="标准值" align="center" prop="standardValue" width="100" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="误差上限" align="center" prop="maxThreshold" width="100" />
      <el-table-column label="误差下限" align="center" prop="minThreshold" width="100" />
      <el-table-column label="致命缺陷数" align="center" prop="criticalQuantity" width="100" />
      <el-table-column label="严重缺陷数" align="center" prop="majorQuantity" width="100" />
      <el-table-column label="轻微缺陷数" align="center" prop="minorQuantity" width="100" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openDefectDialog(scope.row)"> 缺陷列表 </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />

    <!-- 缺陷记录弹窗（内联编辑） -->
    <DefectRecordInlineList ref="defectListRef" :form-type="formType" @refresh="handleRefresh" />
  </div>
</template>
