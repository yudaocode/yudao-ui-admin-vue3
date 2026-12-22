<!-- 转正申请详情页 -->
<script setup lang="ts">
import type { OaRegularApplyRespVO } from '@/api/oa/regular'
import { parseId } from '@/utils'

import { getRegularApply } from '@/api/oa/regular'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaRegularApplyDetail' })

const props = defineProps<{ id?: number | string }>() // 转正申请编号，BPM 通过业务编号传入
const route = useRoute() // 路由参数
const detailLoading = ref(false) // 详情的加载中
const detailData = ref<Partial<OaRegularApplyRespVO>>({}) // 详情数据

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id)
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getRegularApply(id)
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
    <!-- 转正申请信息 -->
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="标题" :span="2"> {{ detailData.title }} </ElDescriptionsItem>
      <ElDescriptionsItem label="紧急程度">
        <DictTag :type="DICT_TYPE.OA_APPLY_URGENCY" :value="detailData.urgency ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="开始时间">
        {{ formatDateTime(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束时间">
        {{ formatDateTime(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="试用期心得" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.experience }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="岗位职责理解" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.understanding }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="试用期成长" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.growth }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="目前不足" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.deficiency }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="工作改进" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.improvement }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="产品意见建议" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.suggestion }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="天数"> {{ detailData.days }} </ElDescriptionsItem>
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
