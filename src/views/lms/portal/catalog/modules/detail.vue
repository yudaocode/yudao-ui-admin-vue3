<!-- 选课报名详情弹窗：课程选课与计划报名 -->
<script lang="ts" setup>
import type { LmsCourseLessonRespVO } from '@/api/lms/course/lesson'
import type { LmsPortalCourseRespVO, LmsPortalPlanCatalogRespVO } from '@/api/lms/portal/catalog'

import {
  enrollPlan,
  getCatalogCourse,
  getCatalogLessonPreview,
  getCatalogPlan,
  joinCourse,
  quitPlan
} from '@/api/lms/portal/catalog'
import {
  DICT_TYPE,
  LmsLessonTypeEnum,
  LmsPlanUserSourceEnum,
  LmsPlanUserStatusEnum
} from '@/utils/constants'
import { formatDate, formatDateTime, formatSeconds } from '@/utils/date'
import { LessonViewer } from '@/views/lms/course/components'

defineOptions({ name: 'LmsPortalCatalogDetail' })
const emit = defineEmits<{
  'course-change': [] // 选课成功
  'lecturer-detail': [id: number] // 查看讲师主页
  'plan-change': [] // 报名或退出计划
}>()

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const loading = ref(false)
const course = ref<LmsPortalCourseRespVO>()
const plan = ref<LmsPortalPlanCatalogRespVO>()

const canEnroll = computed(() => {
  const data = plan.value
  if (!data) {
    return false
  }
  // 不允许开班后补报名时，报名截止取开始时间与报名截止时间中较早的一个
  const startTime = Number(data.startTime)
  const enrollEndTime = Number(data.enrollEndTime)
  const enrollDeadline =
    data.allowLateEnroll === false && startTime < enrollEndTime ? startTime : enrollEndTime
  if (Date.now() > enrollDeadline) {
    return false
  }
  return data.planUserStatus == null || data.planUserStatus === LmsPlanUserStatusEnum.QUIT
}) // 未报名或已退班，且在报名截止前
const canQuit = computed(
  () =>
    plan.value?.planUserStatus === LmsPlanUserStatusEnum.TRAINING &&
    plan.value.planUserSource === LmsPlanUserSourceEnum.SELF
) // 仅自主报名且未结业的可以自助退班
const isFull = computed(() => {
  const data = plan.value
  return !!data && data.maxCount > 0 && data.enrolledCount >= data.maxCount
})
const upcomingLocked = computed(() => !!course.value?.upcoming && !course.value.enrollmentId) // 即将上线且未选课，暂不可加入学习
const upcomingText = computed(() => {
  const time = formatDate(course.value?.publishTime, 'YYYY-MM-DD HH:mm')
  return time ? `即将上线 · ${time} 开放` : '即将上线'
}) // 即将上线标签文案，有上架时间时附带开放时间

/** 打开课程详情 */
async function openCourse(id: number) {
  await load(async () => {
    course.value = await getCatalogCourse(id)
  })
}

/** 打开计划详情 */
async function openPlan(id: number) {
  await load(async () => {
    plan.value = await getCatalogPlan(id)
  })
}

/** 打开弹窗并加载详情，失败时关闭 */
async function load(api: () => Promise<void>) {
  course.value = undefined
  plan.value = undefined
  dialogVisible.value = true
  loading.value = true
  try {
    await api()
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加入课程或继续学习 */
async function handleLearn() {
  let enrollmentId = course.value!.enrollmentId
  if (!enrollmentId) {
    loading.value = true
    try {
      enrollmentId = await joinCourse(course.value!.id)
      message.success('选课成功')
      emit('course-change')
    } finally {
      loading.value = false
    }
  }
  dialogVisible.value = false
  await push({ name: 'LmsPortalLearn', query: { id: enrollmentId } })
}

/** 课时时长文案：音视频为播放时长，PDF、图文、外链为最低停留时长 */
function getDurationText(lesson: LmsCourseLessonRespVO) {
  const duration = lesson.duration ?? 0
  if (lesson.type === LmsLessonTypeEnum.VIDEO || lesson.type === LmsLessonTypeEnum.AUDIO) {
    return formatSeconds(duration)
  }
  return `最低停留 ${duration} 秒`
}

/** 关闭课程详情，查看讲师主页 */
function handleLecturerDetail(id: number) {
  dialogVisible.value = false
  emit('lecturer-detail', id)
}

/** 报名计划 */
async function handleEnroll() {
  const id = plan.value!.id
  loading.value = true
  try {
    await enrollPlan(id)
    message.success('报名成功，请到我的计划中开始学习')
    emit('plan-change')
    plan.value = await getCatalogPlan(id)
  } finally {
    loading.value = false
  }
}

/** 退出计划 */
async function handleQuit() {
  try {
    await message.confirm(`确认退出培训计划“${plan.value!.name}”？`)
  } catch {
    return
  }
  loading.value = true
  try {
    await quitPlan(plan.value!.id)
    message.success('已退出')
    dialogVisible.value = false
    emit('plan-change')
  } finally {
    loading.value = false
  }
}

// ========== 课时试看 ==========

const previewVisible = ref(false)
const previewLoading = ref(false)
const previewLesson = ref<LmsCourseLessonRespVO>()

/** 打开课时试看弹窗，加载失败时关闭 */
async function handlePreviewLesson(lessonId: number) {
  previewLesson.value = undefined
  previewVisible.value = true
  previewLoading.value = true
  try {
    previewLesson.value = await getCatalogLessonPreview(course.value!.id, lessonId)
  } catch (error) {
    previewVisible.value = false
    throw error
  } finally {
    previewLoading.value = false
  }
}

/** 试看后加入学习 */
async function handlePreviewJoin() {
  previewVisible.value = false
  await handleLearn()
}

/** 关闭详情弹窗时，一并关闭试看弹窗 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    previewVisible.value = false
    previewLesson.value = undefined
  }
})

/** 供父组件打开选课报名详情弹窗 */
defineExpose({ openCourse, openPlan })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="course?.name || plan?.name || '详情'"
    max-height="65vh"
    scroll
    width="800"
  >
    <div v-loading="loading" class="min-h-200px" data-testid="lms-catalog-detail">
      <!-- 课程 -->
      <template v-if="course">
        <ElImage
          v-if="course.coverUrl"
          :src="course.coverUrl"
          class="mb-16px block h-220px w-full rounded-4px"
          fit="cover"
        />
        <div class="mb-12px flex flex-wrap gap-8px">
          <ElTag v-if="course.upcoming" type="warning">{{ upcomingText }}</ElTag>
          <ElTag>{{ course.lessonCount }} 课时</ElTag>
          <ElTag v-if="course.totalDuration" type="info">
            总时长 {{ formatSeconds(course.totalDuration) }}
          </ElTag>
          <ElTag type="info">{{ course.studentCount ?? 0 }} 人学习</ElTag>
          <ElTag type="success">{{ course.credit }} 学分</ElTag>
          <ElTag v-if="course.hasCertificate" type="warning">完课发证</ElTag>
          <ElTag v-if="course.sequential" type="info">按顺序学习</ElTag>
        </div>
        <p class="mb-16px">{{ course.introduction }}</p>
        <div
          v-for="item in course.lecturers"
          :key="item.id"
          class="mb-6px flex cursor-pointer items-start gap-10px rounded-6px p-6px -mx-6px transition-colors hover:bg-[var(--el-fill-color-light)]"
          data-testid="lms-catalog-detail-lecturer"
          @click="handleLecturerDetail(item.id)"
        >
          <ElAvatar :src="item.avatar" class="shrink-0">{{ item.name.slice(0, 1) }}</ElAvatar>
          <div class="min-w-0 flex-1">
            <div>
              <span class="font-bold">{{ item.name }}</span>
              <span class="ml-8px text-13px text-[var(--el-text-color-secondary)]">
                {{ item.position }}
              </span>
            </div>
            <p class="text-13px text-[var(--el-text-color-secondary)]">{{ item.introduction }}</p>
          </div>
          <span class="shrink-0 text-12px text-[var(--el-text-color-placeholder)]">
            查看主页 &gt;
          </span>
        </div>
        <ElDivider content-position="left">课程大纲</ElDivider>
        <div v-for="chapter in course.chapters" :key="chapter.id" class="mb-12px">
          <div class="mb-6px font-bold">{{ chapter.name }}</div>
          <div
            v-for="lesson in chapter.lessons"
            :key="lesson.id"
            class="flex items-center gap-8px py-4px"
          >
            <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="lesson.type" />
            <span class="flex-1 truncate">{{ lesson.name }}</span>
            <span v-if="lesson.duration" class="text-12px text-[var(--el-text-color-secondary)]">
              {{ getDurationText(lesson) }}
            </span>
            <ElButton
              v-if="lesson.preview"
              data-testid="lms-catalog-preview-btn"
              plain
              size="small"
              type="success"
              @click="handlePreviewLesson(lesson.id)"
            >
              试看
            </ElButton>
          </div>
        </div>
        <template v-if="course.description">
          <ElDivider content-position="left">课程详情</ElDivider>
          <div v-dompurify-html="course.description" class="break-words"></div>
        </template>
      </template>
      <!-- 培训计划 -->
      <template v-else-if="plan">
        <ElDescriptions :column="1" border>
          <ElDescriptionsItem label="培训方式">
            <DictTag :type="DICT_TYPE.LMS_PLAN_TRAIN_MODE" :value="plan.trainMode" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="培训时间">
            {{ formatDateTime(plan.startTime) }} 至 {{ formatDateTime(plan.endTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="报名截止">
            {{ formatDateTime(plan.enrollEndTime) }}
            <ElTag v-if="plan.allowLateEnroll === false" class="ml-8px" size="small" type="warning">
              开班后停止报名
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="已报名">
            {{ plan.enrolledCount }} / {{ plan.maxCount || '不限' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="简介">{{ plan.description }}</ElDescriptionsItem>
        </ElDescriptions>
        <ElDivider content-position="left">课程清单</ElDivider>
        <div v-for="item in plan.courses" :key="item.courseId" class="mb-8px flex gap-8px">
          <ElTag :type="item.required ? 'danger' : 'info'" size="small">
            {{ item.required ? '必修' : '选修' }}
          </ElTag>
          <span class="flex-1 truncate">{{ item.courseName }}</span>
          <span class="text-12px text-[var(--el-text-color-secondary)]">
            {{ item.lessonCount }} 课时
          </span>
        </div>
        <ElEmpty v-if="!plan.courses?.length" :image-size="60" description="暂无课程" />
        <template v-if="plan.schedules?.length">
          <ElDivider content-position="left">排课安排</ElDivider>
          <div v-for="(item, index) in plan.schedules" :key="index" class="mb-12px">
            <div class="flex items-center gap-8px">
              <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE" :value="item.type" />
              <span class="font-bold">{{ item.title }}</span>
              <ElTag v-if="item.required" size="small" type="danger">必到</ElTag>
            </div>
            <div class="text-13px text-[var(--el-text-color-secondary)]">
              {{ formatDateTime(item.startTime) }} 至 {{ formatDateTime(item.endTime) }}
              {{ item.lecturerName }} {{ item.location }}
            </div>
          </div>
        </template>
        <template v-if="plan.content">
          <ElDivider content-position="left">计划详情</ElDivider>
          <div v-dompurify-html="plan.content" class="break-words"></div>
        </template>
      </template>
    </div>
    <template #footer>
      <ElButton
        v-if="course"
        :disabled="loading || upcomingLocked"
        data-testid="lms-catalog-join-btn"
        type="primary"
        @click="handleLearn"
      >
        {{ upcomingLocked ? '即将上线' : course.enrollmentId ? '继续学习' : '加入学习' }}
      </ElButton>
      <template v-if="plan">
        <ElButton
          v-if="canEnroll"
          :disabled="loading || isFull"
          type="primary"
          @click="handleEnroll"
        >
          {{ isFull ? '名额已满' : '立即报名' }}
        </ElButton>
        <ElButton v-if="canQuit" :disabled="loading" type="danger" @click="handleQuit">
          退出计划
        </ElButton>
      </template>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>

  <!-- 课时试看弹窗 -->
  <Dialog
    v-model="previewVisible"
    :loading="previewLoading"
    :title="`试看：${previewLesson?.name || ''}`"
    data-testid="lms-catalog-preview-dialog"
    destroy-on-close
    width="860"
  >
    <LessonViewer
      v-if="previewLesson"
      :content="previewLesson.content"
      :name="previewLesson.name"
      :type="previewLesson.type"
      :url="previewLesson.url"
    />
    <template #footer>
      <ElButton
        v-if="course && !course.enrollmentId && !course.upcoming"
        :disabled="loading || previewLoading"
        type="primary"
        @click="handlePreviewJoin"
      >
        加入学习
      </ElButton>
      <ElButton @click="previewVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
