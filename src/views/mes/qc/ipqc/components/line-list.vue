<!-- 过程检验单行子列表（只读） -->
<script lang="ts" setup>
import type { MesQcIpqcLinePageReqVO, MesQcIpqcLineRespVO } from '@/api/mes/qc/ipqc/line'

import { getIpqcLinePage } from '@/api/mes/qc/ipqc/line'
import { DICT_TYPE, MesQcTypeEnum } from '@/utils/constants'
import { DefectRecordInlineList } from '@/views/mes/qc/defect-record/components'

defineOptions({ name: 'IpqcLineList' })

const props = defineProps<{
  ipqcId: number
  formType?: string // 表单类型：传递给缺陷记录弹窗
}>()

const loading = ref(false)
const list = ref<MesQcIpqcLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcIpqcLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  ipqcId: undefined
})
const defectListRef = ref<InstanceType<typeof DefectRecordInlineList>>()

/** 打开缺陷记录弹窗 */
function openDefectDialog(row: MesQcIpqcLineRespVO) {
  defectListRef.value?.open(MesQcTypeEnum.IPQC, props.ipqcId, row.id)
}

/** 刷新列表 */
async function handleRefresh() {
  if (!props.ipqcId) {
    return
  }
  queryParams.ipqcId = props.ipqcId
  loading.value = true
  try {
    const data = await getIpqcLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

watch(
  () => props.ipqcId,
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
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="检测项名称" align="center" prop="indicatorName" min-width="150" />
      <ElTableColumn label="检测项类型" align="center" prop="indicatorType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="scope.row.indicatorType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="检测工具" align="center" prop="toolName" width="120" />
      <ElTableColumn label="检测方法" align="center" prop="checkMethod" min-width="180" />
      <ElTableColumn label="标准值" align="center" prop="standardValue" width="100" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="误差上限" align="center" prop="maxThreshold" width="100" />
      <ElTableColumn label="误差下限" align="center" prop="minThreshold" width="100" />
      <ElTableColumn label="致命缺陷数" align="center" prop="criticalQuantity" width="100" />
      <ElTableColumn label="严重缺陷数" align="center" prop="majorQuantity" width="100" />
      <ElTableColumn label="轻微缺陷数" align="center" prop="minorQuantity" width="100" />
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="openDefectDialog(scope.row)"> 缺陷列表 </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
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
