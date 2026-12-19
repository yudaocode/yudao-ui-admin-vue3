<!-- 离职申请详情页 -->
<script setup lang="ts">
import type { OaResignApplyRespVO } from '@/api/oa/resign'
import { parseId } from '@/utils'

import { getResignApply } from '@/api/oa/resign'
import { UserSelectV2 } from '@/views/system/user/components'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaResignApplyDetail' })

const props = defineProps<{ id?: number | string }>() // 离职申请编号，BPM 通过业务编号传入
const route = useRoute()
const detailLoading = ref(false)
const detailData = ref<OaResignApplyRespVO>({ hasPendingReimbursement: false })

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
    <el-descriptions :column="2" border>
      <el-descriptions-item label="标题" :span="2"> {{ detailData.title }} </el-descriptions-item>
      <el-descriptions-item label="紧急程度">
        <DictTag :type="DICT_TYPE.OA_APPLY_URGENCY" :value="detailData.urgency ?? ''" />
      </el-descriptions-item>
      <el-descriptions-item label="工作交接人">
        <UserSelectV2 :model-value="detailData.handoverUserId" disabled />
      </el-descriptions-item>
      <el-descriptions-item label="未完成事宜" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.unfinishedWork }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="申请原因" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.reason }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="是否有费用报销未完成">
        <DictTag
          :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
          :value="detailData.hasPendingReimbursement ?? ''"
        />
      </el-descriptions-item>
      <el-descriptions-item label="申请人"> {{ detailData.creatorName }} </el-descriptions-item>
      <el-descriptions-item label="申请时间">
        {{ formatDateTime(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="审批状态">
        <el-tag v-if="detailData.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </el-tag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detailData.status ?? ''"
        />
      </el-descriptions-item>
    </el-descriptions>
  </div>
</template>
