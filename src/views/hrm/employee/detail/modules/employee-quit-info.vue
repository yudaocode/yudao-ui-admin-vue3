<script lang="ts" setup>
import type { HrmEmployeeQuitInfoRespVO } from '@/api/hrm/employee/quit-info'
import { DICT_TYPE } from '@/utils/constants'
import { getEmployeeQuitInfo } from '@/api/hrm/employee/quit-info'
import {
  formatEmployeeQuitReason,
  formatEmployeeQuitType,
  formatHrmDate,
  formatHrmDateTime
} from '@/views/hrm/utils'

defineOptions({ name: 'HrmEmployeeQuitInfo' })

const props = defineProps<{
  employeeId: number
}>()
const emit = defineEmits<{
  edit: []
}>() // 定义 edit 事件，用于编辑离职信息

const loading = ref(false) // 详情的加载中
const quitInfo = ref<HrmEmployeeQuitInfoRespVO>() // 离职信息

/** 获取离职信息 */
async function getQuitInfo() {
  loading.value = true
  try {
    quitInfo.value = await getEmployeeQuitInfo(props.employeeId)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getQuitInfo)

/** 离职信息变更后刷新 */
defineExpose({ getQuitInfo })
</script>

<template>
  <ContentWrap v-if="quitInfo" v-loading="loading" title="离职信息">
    <!-- 操作栏 -->
    <div class="tab-toolbar">
      <ElButton v-hasPermi="['hrm:employee:update']" type="primary" plain @click="emit('edit')">
        <Icon icon="ep:edit" class="mr-5px" />编辑离职信息
      </ElButton>
    </div>
    <ElDescriptions :column="3" border>
      <ElDescriptionsItem label="计划离职时间">
        {{ formatHrmDateTime(quitInfo.planQuitTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请离职">
        {{ formatHrmDate(quitInfo.applyQuitTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="薪资结算">
        {{ formatHrmDate(quitInfo.salarySettlementTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="离职类型">
        {{ formatEmployeeQuitType(quitInfo.type) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="离职原因">
        {{ formatEmployeeQuitReason(quitInfo.reason) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="原员工状态">
        <dict-tag
          v-if="quitInfo.oldEmployeeStatus != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
          :value="quitInfo.oldEmployeeStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注" :span="3">{{ quitInfo.remark }}</ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>

<style scoped>
.tab-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
</style>
