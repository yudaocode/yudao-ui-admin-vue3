<!-- 设备台账保养记录列表 -->
<script lang="ts" setup>
import type {
  MesDvMaintenRecordPageReqVO,
  MesDvMaintenRecordRespVO
} from '@/api/mes/dv/mainten-record'

import { getMaintenRecordPage } from '@/api/mes/dv/mainten-record'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'MachineryMaintenRecordList' })

const props = defineProps<{
  machineryId: number
}>()

const loading = ref(false)
const list = ref<MesDvMaintenRecordRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesDvMaintenRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  machineryId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  if (!queryParams.machineryId) {
    return
  }
  loading.value = true
  try {
    const data = await getMaintenRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 监听 machineryId 变化，自动加载 */
watch(
  () => props.machineryId,
  (val) => {
    queryParams.machineryId = val
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="计划编码" align="center" prop="planCode" width="120" />
      <el-table-column label="计划名称" align="center" prop="planName" min-width="120" />
      <el-table-column
        label="开始时间"
        align="center"
        prop="planStartDate"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column
        label="结束日期"
        align="center"
        prop="planEndDate"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="频率数量" align="center" prop="planCycleCount" width="100" />
      <el-table-column label="频率类型" align="center" prop="planCycleType" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_CYCLE_TYPE" :value="scope.row.planCycleType" />
        </template>
      </el-table-column>
      <el-table-column
        label="保养时间"
        align="center"
        prop="maintenTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="保养人" align="center" prop="nickname" width="100" />
      <el-table-column label="设备编码" align="center" prop="machineryCode" width="120" />
      <el-table-column label="设备名称" align="center" prop="machineryName" width="120" />
      <el-table-column label="品牌" align="center" prop="machineryBrand" width="100" />
      <el-table-column label="规格型号" align="center" prop="machinerySpecification" width="120" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MAINTEN_RECORD_STATUS" :value="scope.row.status" />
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
  </div>
</template>
