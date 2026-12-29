<!-- 考前确认弹窗 -->
<script lang="ts" setup>
import type { ExamPortalPreCheckRespVO } from '@/api/exam/portal/exam'

import { getPreCheck, startAnswer } from '@/api/exam/portal/exam'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ExamPreCheck' })

const emit = defineEmits<{ success: [answerId: number] }>()

const dialogVisible = ref(false) // 弹窗是否展示
const loading = ref(false) // 是否加载中
const starting = ref(false) // 是否开考中
const data = ref<ExamPortalPreCheckRespVO>() // 考前确认信息
const agreed = ref(false) // 是否已阅读须知
const password = ref('') // 考场口令

const rules = computed(() => {
  const exam = data.value
  if (!exam) {
    return []
  }
  const result = [
    exam.durationMinutes > 0
      ? `作答限时 ${exam.durationMinutes} 分钟，最晚 ${formatDateTime(exam.endTime)} 截止；中途离开仍会计时。`
      : `不限作答时长，${formatDateTime(exam.endTime)} 截止。`,
    `最晚 ${formatDateTime(exam.entryEndTime)} 进场，逾期不能开考。`,
    '到达截止时间后，系统自动交卷。'
  ]
  if (exam.minSubmitMinutes > 0) {
    result.push(`开考 ${exam.minSubmitMinutes} 分钟后才能交卷。`)
  }
  result.push(
    exam.maxSwitchCount > 0
      ? `切换窗口会被记录，达到 ${exam.maxSwitchCount} 次后自动交卷。`
      : '切换窗口会被记录，请勿离开考场页面。'
  )
  if (exam.singleSession) {
    result.push('同一时间只能在一个设备上答题。')
  }
  return result
})

/** 打开弹窗 */
async function open(examinationId: number) {
  dialogVisible.value = true
  data.value = undefined
  agreed.value = false
  password.value = ''
  loading.value = true
  try {
    data.value = await getPreCheck(examinationId)
  } catch {
    dialogVisible.value = false
  } finally {
    loading.value = false
  }
}

/** 开始考试 */
async function handleStart() {
  if (
    !data.value ||
    !agreed.value ||
    (data.value.passwordRequired && !password.value) ||
    starting.value
  ) {
    return
  }
  starting.value = true
  try {
    const answerId = await startAnswer({
      examinationId: data.value.id,
      password: password.value || undefined
    })
    dialogVisible.value = false
    emit('success', answerId)
  } finally {
    starting.value = false
  }
}

/** 供父组件打开考前确认弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="data?.name || '考前确认'" width="600px">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="data">
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="总题数">{{ data.questionCount }} 题</ElDescriptionsItem>
          <ElDescriptionsItem label="总分 / 及格">
            {{ data.fullScore }} / {{ data.passScore }} 分
          </ElDescriptionsItem>
          <ElDescriptionsItem label="作答限时">
            {{ data.durationMinutes > 0 ? `${data.durationMinutes} 分钟` : '不限' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="剩余次数">
            {{ data.remainingCount == null ? '不限' : `${data.remainingCount} 次` }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <h4 class="mb-8px mt-16px">考试规则</h4>
        <ol class="my-0 pl-20px leading-26px">
          <li v-for="rule in rules" :key="rule">{{ rule }}</li>
        </ol>
        <template v-if="data.notice">
          <h4 class="mb-8px mt-16px">考前须知</h4>
          <div v-dompurify-html="data.notice" class="notice"></div>
        </template>
        <div v-if="data.passwordRequired" class="mt-16px flex items-center gap-10px">
          <label class="flex-none" for="exam-password">考场口令</label>
          <ElInput
            id="exam-password"
            v-model="password"
            :maxlength="32"
            autocomplete="off"
            class="!w-240px"
            placeholder="请输入考场口令"
            show-password
            @keyup.enter="handleStart"
          />
        </div>
        <ElCheckbox v-model="agreed" class="mt-12px">我已阅读并遵守考试规则</ElCheckbox>
      </template>
    </div>
    <template #footer>
      <ElButton
        :disabled="!data || !agreed || (data.passwordRequired && !password)"
        :loading="starting"
        type="primary"
        @click="handleStart"
      >
        开始考试
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <!-- TODO @AI：下面 unocss 掉么？ -->
</template>

<style lang="scss" scoped>
.notice {
  max-height: 200px;
  padding: 10px 14px;
  overflow: auto;
  overflow-wrap: anywhere;
  background-color: var(--el-fill-color-light);
  border-radius: 4px;
}
</style>
