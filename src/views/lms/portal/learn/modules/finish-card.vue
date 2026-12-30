<!-- 课时学习页：结课总览卡，含合规承诺确认与讲师签字核验状态 -->
<script lang="ts" setup>
import type { LmsPortalLearnRespVO } from '@/api/lms/portal/learn'

import { acknowledgeEnrollment } from '@/api/lms/portal/learn'
import { formatDateTime, formatSeconds } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'LmsPortalFinishCard' })
const props = defineProps<{
  learn: LmsPortalLearnRespVO // 课程学习信息
}>()
const emit = defineEmits<{ acknowledged: [] }>()

const message = useMessage()
const { push } = useRouter()

const DEFAULT_ACK_TEXT = '我已认真学习本课程全部内容，理解并承诺在工作中严格遵守相关规范' // 默认合规承诺文案

const ackLoading = ref(false)

const canViewCredit = computed(() => checkPermi(['lms:portal-credit:query'])) // 是否有“我的学分”菜单
const canViewCertificate = computed(() => checkPermi(['lms:portal-certificate:query'])) // 是否有“我的证书”菜单
const signOffWaitingText = computed(() =>
  props.learn.requireAcknowledgement && !props.learn.acknowledgeTime
    ? '请先完成上方合规承诺确认，再等待讲师核验'
    : '等待讲师/管理员当面核验通过'
) // 讲师未签字时的等待提示

/** 确认合规承诺 */
async function handleAcknowledge() {
  ackLoading.value = true
  try {
    await acknowledgeEnrollment(props.learn.enrollmentId)
    message.success('已确认合规承诺')
    emit('acknowledged')
  } finally {
    ackLoading.value = false
  }
}
</script>

<template>
  <ContentWrap data-testid="lms-learn-finish-card">
    <div class="mb-12px flex items-center gap-8px text-16px font-bold">
      <Icon :size="22" color="var(--el-color-success)" icon="ep:circle-check-filled" />
      恭喜你完成本课程！
    </div>
    <!-- 统计摘要 -->
    <div class="grid grid-cols-2 gap-12px md:grid-cols-4">
      <div class="rounded-4px bg-[var(--el-fill-color-light)] p-12px">
        <div class="text-12px text-[var(--el-text-color-secondary)]">已完成课时</div>
        <div class="mt-4px text-18px font-bold">
          {{ learn.finishedLessonCount ?? 0 }} / {{ learn.lessonCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-4px bg-[var(--el-fill-color-light)] p-12px">
        <div class="text-12px text-[var(--el-text-color-secondary)]">累计有效学时</div>
        <div class="mt-4px text-18px font-bold">
          {{ formatSeconds(learn.effectiveDuration ?? 0) }}
        </div>
      </div>
      <div
        v-if="learn.credit && learn.credit > 0"
        class="rounded-4px bg-[var(--el-fill-color-light)] p-12px"
      >
        <div class="text-12px text-[var(--el-text-color-secondary)]">奖励学分</div>
        <div class="mt-4px flex items-center gap-8px">
          <span class="text-18px font-bold">+{{ learn.credit }}</span>
          <ElLink
            v-if="canViewCredit"
            type="primary"
            underline="never"
            @click="push({ name: 'LmsPortalCredit' })"
          >
            查看我的学分
          </ElLink>
        </div>
      </div>
      <div v-if="learn.hasCertificate" class="rounded-4px bg-[var(--el-fill-color-light)] p-12px">
        <div class="text-12px text-[var(--el-text-color-secondary)]">完课证书</div>
        <div class="mt-4px flex items-center gap-8px">
          <span class="text-18px font-bold text-[var(--el-color-success)]">已获证</span>
          <ElLink
            v-if="canViewCertificate"
            type="primary"
            underline="never"
            @click="push({ name: 'LmsPortalCertificate' })"
          >
            查看我的证书
          </ElLink>
        </div>
      </div>
    </div>
    <!-- 合规承诺 -->
    <div v-if="learn.requireAcknowledgement" class="mt-16px" data-testid="lms-learn-ack-section">
      <ElAlert
        v-if="learn.acknowledgeTime"
        :closable="false"
        :title="`已确认合规承诺（${formatDateTime(learn.acknowledgeTime)}）`"
        show-icon
        type="success"
      />
      <div
        v-else
        class="rounded-4px border border-[var(--el-color-primary-light-5)] border-solid p-12px"
      >
        <div class="mb-8px font-bold">合规承诺</div>
        <p class="mb-12px whitespace-pre-wrap text-14px leading-22px">
          {{ learn.acknowledgementText || DEFAULT_ACK_TEXT }}
        </p>
        <ElButton
          :loading="ackLoading"
          data-testid="lms-learn-ack-btn"
          type="primary"
          @click="handleAcknowledge"
        >
          我已理解并遵守
        </ElButton>
      </div>
    </div>
    <!-- 讲师签字核验 -->
    <div v-if="learn.requireSignOff" class="mt-16px" data-testid="lms-learn-sign-off-section">
      <ElAlert
        v-if="learn.signOffTime"
        :closable="false"
        :title="`讲师核验已通过：${learn.signOffUserNickname ?? ''} 于 ${formatDateTime(learn.signOffTime)} 签字确认`"
        show-icon
        type="success"
      />
      <ElAlert v-else :closable="false" :title="signOffWaitingText" show-icon type="warning" />
    </div>
  </ContentWrap>
</template>
