<!-- 加班申请详情页 -->
<script setup lang="ts">
import type { OaOvertimeApplyRespVO } from '@/api/oa/overtime'
import { parseId } from '@/utils'

import { getOvertimeApply } from '@/api/oa/overtime'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaOvertimeApplyDetail' })

const props = defineProps<{ id?: number | string }>() // 加班申请编号，BPM 通过业务编号传入
const route = useRoute() // 路由参数
const detailLoading = ref(false) // 详情的加载中
const detailData = ref<Partial<OaOvertimeApplyRespVO>>({}) // 详情数据

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id)
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getOvertimeApply(id)
  } finally {
    detailLoading.value = false
  }
}

watch(
  () => props.id || route.params.id || route.query.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <div v-loading="detailLoading">
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="标题" :span="2"> {{ detailData.title }} </ElDescriptionsItem>
      <ElDescriptionsItem label="紧急程度">
        <DictTag :type="DICT_TYPE.OA_APPLY_URGENCY" :value="detailData.urgency ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="加班类型">
        <DictTag :type="DICT_TYPE.OA_OVERTIME_TYPE" :value="detailData.type ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="开始时间">
        {{ formatDateTime(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束时间">
        {{ formatDateTime(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请原因" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.reason }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="天数"> {{ detailData.days }} 天 </ElDescriptionsItem>
      <ElDescriptionsItem label="申请人"> {{ detailData.creatorName }} </ElDescriptionsItem>
      <ElDescriptionsItem label="申请时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="审批状态">
        <ElTag v-if="detailData.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </ElTag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detailData.status ?? ''"
        />
      </ElDescriptionsItem>
    </ElDescriptions>
  </div>
</template>
