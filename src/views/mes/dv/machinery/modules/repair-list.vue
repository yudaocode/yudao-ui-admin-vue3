<!-- 设备台账维修工单列表 -->
<script lang="ts" setup>
import type { MesDvRepairPageReqVO, MesDvRepairRespVO } from '@/api/mes/dv/repair'

import { getRepairPage } from '@/api/mes/dv/repair'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'MachineryRepairList' })

const props = defineProps<{
  machineryId: number
}>()

const loading = ref(false)
const list = ref<MesDvRepairRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesDvRepairPageReqVO>({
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
    const data = await getRepairPage(queryParams)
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
      <el-table-column label="维护单编号" align="center" prop="code" width="120" />
      <el-table-column label="维修单名称" align="center" prop="name" min-width="120" />
      <el-table-column
        label="保修日期"
        align="center"
        prop="requireDate"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column
        label="维修完成日期"
        align="center"
        prop="finishDate"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column
        label="验收日期"
        align="center"
        prop="confirmDate"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="维修人员" align="center" prop="acceptedUserNickname" width="100" />
      <el-table-column label="验收人员" align="center" prop="confirmUserNickname" width="100" />
      <el-table-column label="维修结果" align="center" prop="result" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_REPAIR_RESULT" :value="scope.row.result" />
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_REPAIR_STATUS" :value="scope.row.status" />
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
