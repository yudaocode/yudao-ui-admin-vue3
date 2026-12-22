<!-- 离职申请详情页 -->
<script setup lang="ts">
import type { OaResignApplyRespVO } from '@/api/oa/resign'
import { parseId } from '@/utils'

import { getResignApply } from '@/api/oa/resign'
import { UserDialogSelect } from '@/views/system/user/components'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaResignApplyDetail' })

const props = defineProps<{ id?: number | string }>() // 离职申请编号，BPM 通过业务编号传入
const route = useRoute()
const detailLoading = ref(false)
const detailData = ref<Partial<OaResignApplyRespVO>>({ hasPendingReimbursement: false })

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id)
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getResignApply(id)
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
      <ElDescriptionsItem label="工作交接人">
        <UserDialogSelect :model-value="detailData.handoverUserId" disabled />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="未完成事宜" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.unfinishedWork }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请原因" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.reason }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="是否有费用报销未完成">
        <DictTag
          :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
          :value="detailData.hasPendingReimbursement ?? ''"
        />
      </ElDescriptionsItem>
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
