<script setup lang="ts">
import type { OaDiscussionRespVO } from '@/api/oa/discussion'
import type { OaVoteOptionRespVO } from '@/api/oa/discussion/vote'
import { voteDiscussion } from '@/api/oa/discussion/vote'
import { formatRatioAsPercent } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { getDiscussionVoteModeName } from '@/views/oa/utils'

defineOptions({ name: 'OaDiscussionVote' })

const props = defineProps<{ detail: OaDiscussionRespVO }>()
const detail = toRef(props, 'detail') // 讨论详情
const emit = defineEmits<{ success: [] }>() // 投票成功
const message = useMessage() // 消息提示
const selectedOptionIds = ref<number[]>([]) // 多选选项
const selectedOptionId = ref<number>() // 单选选项
const submitLoading = ref(false) // 投票提交中
const hasVoted = computed(() => detail.value?.voteOptions?.some((item) => item.voted) || false) // 是否已投票
const votedOptionIds = computed(
  () => detail.value?.voteOptions?.filter((item) => item.voted).map((item) => item.id!) || []
) // 已投票选项编号
const voteStatus = computed<string>(() => {
  const now = Date.now()
  const startTime = new Date(detail.value?.voteStartTime || 0).getTime()
  const endTime = new Date(detail.value?.voteEndTime || 0).getTime()
  if (now < startTime) {
    return 'notStarted'
  }
  return now > endTime ? 'ended' : 'ongoing'
}) // 投票状态
const voteStatusText = computed(() =>
  voteStatus.value === 'notStarted' ? '未开始' : voteStatus.value === 'ended' ? '已结束' : '进行中'
) // 投票状态文本
const voteStatusTagType = computed(() =>
  voteStatus.value === 'ongoing' ? 'success' : voteStatus.value === 'ended' ? 'info' : 'warning'
) // 投票状态标签类型
const voteDisabled = computed(() => {
  if (voteStatus.value !== 'ongoing') {
    return true
  }
  return detail.value.voteMultiple
    ? votedOptionIds.value.length >= (detail.value.voteOptions?.length || 0)
    : hasVoted.value
}) // 是否禁止投票
const voteCount = computed(() =>
  (detail.value?.voteOptions || []).reduce((total, item) => total + (item.voteCount || 0), 0)
) // 投票总票数

/** 获得投票选项百分比 */
function getVotePercentage(option: OaVoteOptionRespVO) {
  return Number(formatRatioAsPercent(option.voteCount || 0, voteCount.value, 0))
}

/** 提交投票 */
async function submitVote() {
  if (!detail.value?.id || submitLoading.value) {
    return
  }
  // 校验投票选项
  const optionIds = detail.value.voteMultiple
    ? selectedOptionIds.value.filter((optionId) => !votedOptionIds.value.includes(optionId))
    : selectedOptionId.value
      ? [selectedOptionId.value]
      : []
  if (optionIds.length === 0) {
    message.warning('请选择投票选项')
    return
  }
  // 提交投票
  submitLoading.value = true
  try {
    await voteDiscussion(detail.value.id, optionIds)
    message.success('投票成功')
    // 刷新投票结果
    emit('success')
  } finally {
    submitLoading.value = false
  }
}

watch(
  () => props.detail,
  (discussion) => {
    selectedOptionIds.value =
      discussion.voteOptions?.filter((item) => item.voted).map((item) => item.id!) || []
    selectedOptionId.value = selectedOptionIds.value[0]
  },
  { immediate: true }
)
</script>

<template>
  <ElCard shadow="never" class="my-16px">
    <template #header>
      <div class="flex items-center justify-between">
        <span>投票（{{ getDiscussionVoteModeName(detail.voteMultiple) }}）</span>
        <ElTag :type="voteStatusTagType">{{ voteStatusText }}</ElTag>
      </div>
    </template>
    <div class="mb-12px text-13px text-[var(--el-text-color-secondary)]">
      {{ formatDateTime(detail.voteStartTime) }} 至 {{ formatDateTime(detail.voteEndTime) }}
    </div>
    <ElCheckboxGroup v-if="detail.voteMultiple" v-model="selectedOptionIds">
      <div v-for="option in detail.voteOptions" :key="option.id" class="mb-14px">
        <ElCheckbox :value="option.id" :disabled="voteStatus !== 'ongoing' || !!option.voted">
          {{ option.title }}（{{ option.voteCount || 0 }} 票）
        </ElCheckbox>
        <ElProgress
          :percentage="getVotePercentage(option)"
          :color="option.color || undefined"
          :stroke-width="8"
        />
        <ElPopover v-if="option.voterUserNames?.length" trigger="click" title="投票人" :width="240">
          <template #reference><ElButton link type="primary">查看投票人</ElButton></template>
          <div class="break-words">{{ option.voterUserNames.join('、') }}</div>
        </ElPopover>
      </div>
    </ElCheckboxGroup>
    <ElRadioGroup v-else v-model="selectedOptionId" class="!block">
      <div v-for="option in detail.voteOptions" :key="option.id" class="mb-14px">
        <ElRadio :value="option.id" :disabled="voteDisabled">
          {{ option.title }}（{{ option.voteCount || 0 }} 票）
        </ElRadio>
        <ElProgress
          :percentage="getVotePercentage(option)"
          :color="option.color || undefined"
          :stroke-width="8"
        />
        <ElPopover v-if="option.voterUserNames?.length" trigger="click" title="投票人" :width="240">
          <template #reference><ElButton link type="primary">查看投票人</ElButton></template>
          <div class="break-words">{{ option.voterUserNames.join('、') }}</div>
        </ElPopover>
      </div>
    </ElRadioGroup>
    <ElButton v-if="!voteDisabled" type="primary" :loading="submitLoading" @click="submitVote">
      提交投票
    </ElButton>
    <ElTag v-else-if="hasVoted" type="success">已投票</ElTag>
  </ElCard>
</template>
