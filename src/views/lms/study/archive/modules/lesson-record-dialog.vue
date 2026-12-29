<!-- 课时学习明细弹窗 -->
<script lang="ts" setup>
// TODO DONE @AI：想了下，要不抽屉都想改成 model 把。；已改为 Dialog 弹窗，LMS 其余 3 个抽屉同步改造
import type { LmsEnrollmentRespVO } from '@/api/lms/study/enrollment'
import type { LmsLessonRecordRespVO } from '@/api/lms/study/lesson-record'

import { getLessonRecordList } from '@/api/lms/study/lesson-record'
import { DICT_TYPE, LmsEnrollmentStatusEnum, LmsLessonTypeEnum } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'

import LessonVerifyForm from './lesson-verify-form.vue'

defineOptions({ name: 'LmsLessonRecordDialog' })
const emit = defineEmits<{ success: [] }>()

const dialogVisible = ref(false)
const loading = ref(false)
const enrollment = ref<LmsEnrollmentRespVO>()
const list = ref<LmsLessonRecordRespVO[]>([])
const verifyFormRef = ref<InstanceType<typeof LessonVerifyForm>>()

/** 是否音视频课时 */
function isMedia(type: number) {
  return type === LmsLessonTypeEnum.VIDEO || type === LmsLessonTypeEnum.AUDIO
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
          <ElButton
            v-if="!item.finished && enrollment?.status !== LmsEnrollmentStatusEnum.WITHDRAWN"
            v-hasPermi="['lms:study-archive:verify']"
            link
            type="primary"
            @click="handleVerify(item)"
          >
            人工核销
          </ElButton>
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
