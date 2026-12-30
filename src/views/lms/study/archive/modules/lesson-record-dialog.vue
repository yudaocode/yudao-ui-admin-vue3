<!-- 课时学习明细弹窗 -->
<script lang="ts" setup>
import type { LmsEnrollmentRespVO } from '@/api/lms/study/enrollment'
import type { LmsLessonRecordRespVO } from '@/api/lms/study/lesson-record'

import { signOffEnrollment } from '@/api/lms/study/enrollment'
import { getLessonRecordList, resetLessonRecord } from '@/api/lms/study/lesson-record'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE, LmsEnrollmentStatusEnum, LmsLessonTypeEnum } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'

import LessonVerifyForm from './lesson-verify-form.vue'

defineOptions({ name: 'LmsLessonRecordDialog' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const userStore = useUserStore()

const dialogVisible = ref(false)
const loading = ref(false)
const enrollment = ref<LmsEnrollmentRespVO>()
const list = ref<LmsLessonRecordRespVO[]>([])
const signOffLoading = ref(false)
const verifyFormRef = ref<InstanceType<typeof LessonVerifyForm>>()

const showSignOffBar = computed(
  () => !!enrollment.value?.requireAcknowledgement || !!enrollment.value?.requireSignOff
) // 是否展示结课核验状态栏
const waitingAcknowledge = computed(
  () => !!enrollment.value?.requireAcknowledgement && !enrollment.value.acknowledgeTime
) // 是否仍需等待学员确认合规承诺，此时不能签字

/** 是否音视频课时 */
function isMedia(type: number) {
  return type === LmsLessonTypeEnum.VIDEO || type === LmsLessonTypeEnum.AUDIO
}

/** 是否已有学习记录，可以重置 */
function hasProgress(item: LmsLessonRecordRespVO) {
  return (
    item.finished || item.effectiveDuration > 0 || item.progress > 0 || !!item.lastHeartbeatTime
  )
}

/** 加载课时明细 */
async function getList() {
  loading.value = true
  try {
    list.value = await getLessonRecordList(enrollment.value!.id)
  } finally {
    loading.value = false
  }
}

/** 打开明细 */
async function open(row: LmsEnrollmentRespVO) {
  enrollment.value = row
  list.value = []
  dialogVisible.value = true
  await getList()
}

/** 人工核销 */
function handleVerify(row: LmsLessonRecordRespVO) {
  verifyFormRef.value?.open(enrollment.value!.id, row.lessonId)
}

/** 重置课时的学习记录 */
async function handleReset(row: LmsLessonRecordRespVO) {
  try {
    await message.confirm('确认重置该课时的学习记录？关联作业记录将一并清除，课程进度将重新计算')
  } catch {
    return
  }
  await resetLessonRecord({ enrollmentId: enrollment.value!.id, lessonId: row.lessonId })
  message.success('重置成功')
  await getList()
  emit('success')
}

/** 讲师签字核验通过 */
async function handleSignOff() {
  const current = enrollment.value
  if (!current) {
    return
  }
  try {
    await message.confirm(`确认已当面核验「${current.nickname ?? ''}」的学习成果并签字通过？`)
  } catch {
    return
  }
  signOffLoading.value = true
  try {
    await signOffEnrollment(current.id)
  } finally {
    signOffLoading.value = false
  }
  message.success('签字核验成功')
  // 签字人即当前登录用户，直接更新弹窗状态，无需重新查询
  enrollment.value = {
    ...current,
    signOffUserId: userStore.getUser.id,
    signOffUserNickname: userStore.getUser.nickname,
    signOffTime: new Date()
  }
  emit('success')
}

/** 核销成功 */
async function handleVerifySuccess() {
  await getList()
  emit('success')
}

/** 供父组件打开课时学习明细弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="`学习明细 - ${enrollment?.nickname ?? ''}《${enrollment?.courseName ?? ''}》`"
    max-height="65vh"
    scroll
    width="960"
  >
    <div v-loading="loading" class="min-h-200px" data-testid="lms-lesson-record-dialog">
      <!-- 结课核验状态 -->
      <div
        v-if="enrollment && showSignOffBar"
        class="mb-12px flex flex-wrap items-center gap-x-24px gap-y-8px rounded-4px bg-[var(--el-fill-color-light)] px-12px py-10px text-13px"
        data-testid="lms-lesson-sign-off-bar"
      >
        <span class="font-bold">结课核验</span>
        <span v-if="enrollment.requireAcknowledgement">
          合规承诺：
          <span v-if="enrollment.acknowledgeTime" class="text-[var(--el-color-success)]">
            已确认（{{ formatDateTime(enrollment.acknowledgeTime) }}）
          </span>
          <span v-else class="text-[var(--el-color-warning)]">待学员确认</span>
        </span>
        <span v-if="enrollment.requireSignOff">
          讲师核验：
          <span v-if="enrollment.signOffTime" class="text-[var(--el-color-success)]">
            已由 {{ enrollment.signOffUserNickname }} 于
            {{ formatDateTime(enrollment.signOffTime) }} 签字通过
          </span>
          <span v-else class="text-[var(--el-color-warning)]">待签字</span>
        </span>
        <!-- 已完课且未签字时可签字；需合规承诺但学员未确认时禁用，外层 span 使禁用按钮仍可触发提示 -->
        <ElTooltip
          v-if="
            enrollment.requireSignOff &&
            !enrollment.signOffTime &&
            enrollment.status === LmsEnrollmentStatusEnum.FINISHED
          "
          :disabled="!waitingAcknowledge"
          content="学员尚未确认合规承诺，确认后才能签字"
          placement="top"
        >
          <span class="ml-auto">
            <ElButton
              v-hasPermi="['lms:study-archive:update']"
              :disabled="waitingAcknowledge"
              :loading="signOffLoading"
              data-testid="lms-lesson-sign-off-btn"
              size="small"
              type="primary"
              @click="handleSignOff"
            >
              确认签字
            </ElButton>
          </span>
        </ElTooltip>
      </div>
      <ElEmpty v-if="!loading && !list.length" description="暂无课时" />
      <div
        v-for="item in list"
        :key="item.lessonId"
        class="mb-12px rounded-4px border border-[var(--el-border-color-light)] border-solid p-12px"
      >
        <div class="flex items-center justify-between">
          <div class="flex min-w-0 items-center gap-8px">
            <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="item.type" />
            <span class="truncate font-bold">{{ item.lessonName }}</span>
            <ElTag :type="item.finished ? 'success' : 'info'" size="small">
              {{ item.finished ? '已完成' : '未完成' }}
            </ElTag>
          </div>
          <div v-if="enrollment?.status !== LmsEnrollmentStatusEnum.WITHDRAWN" class="shrink-0">
            <ElButton
              v-if="!item.finished"
              v-hasPermi="['lms:study-archive:verify']"
              link
              type="primary"
              @click="handleVerify(item)"
            >
              人工核销
            </ElButton>
            <ElButton
              v-if="hasProgress(item)"
              v-hasPermi="['lms:study-archive:update']"
              data-testid="lms-lesson-reset-btn"
              link
              type="warning"
              @click="handleReset(item)"
            >
              重置
            </ElButton>
          </div>
        </div>
        <template v-if="isMedia(item.type)">
          <ElProgress :percentage="item.progress" class="my-8px" />
          <div class="flex flex-wrap gap-x-16px text-13px text-[var(--el-text-color-secondary)]">
            <span>
              有效时长：{{ formatSeconds(item.effectiveDuration) }} /
              {{ formatSeconds(item.duration) }}
            </span>
            <span>最远观看：{{ formatSeconds(item.maxWatchedPosition) }}</span>
            <span>续播位置：{{ formatSeconds(item.lastPosition) }}</span>
          </div>
        </template>
        <div class="mt-8px text-13px text-[var(--el-text-color-secondary)]">
          <span v-if="item.finishTime" class="mr-16px">
            完成时间：{{ formatDateTime(item.finishTime) }}
          </span>
          <span v-if="item.verifyTime">
            {{ item.verifyUserNickname }} 于 {{ formatDateTime(item.verifyTime) }} 核销：{{
              item.verifyReason
            }}
          </span>
        </div>
      </div>
    </div>
  </Dialog>

  <!-- 表单弹窗：人工核销 -->
  <LessonVerifyForm ref="verifyFormRef" @success="handleVerifySuccess" />
</template>
