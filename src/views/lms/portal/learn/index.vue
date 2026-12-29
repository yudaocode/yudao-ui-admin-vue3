<!-- 课时学习页 -->
<script lang="ts" setup>
import type {
  LmsPortalHeartbeatRespVO,
  LmsPortalLearnRespVO,
  LmsPortalLessonRespVO
} from '@/api/lms/portal/learn'

import { useIntervalFn } from '@vueuse/core'

import { completeLesson, getLearn, getLearnLesson, sendHeartbeat } from '@/api/lms/portal/learn'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE, LmsLessonTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { AttachmentList } from '@/views/lms/components'
import { LessonViewer } from '@/views/lms/course/components'

import HomeworkPanel from './modules/homework-panel.vue'
import QaPanel from './modules/qa-panel.vue'

defineOptions({ name: 'LmsPortalLearn' })

const HEARTBEAT_INTERVAL = 30_000 // 心跳间隔，单位：毫秒

const message = useMessage()
const { back, push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const enrollmentId = parseId(useRoute().query.id) // 选课编号，参数无效时为空

const loading = ref(false)
const lessonLoading = ref(false)
const loadFailed = ref(false)
const learn = ref<LmsPortalLearnRespVO>()
const lessonId = ref<number>()
const lesson = ref<LmsPortalLessonRespVO>()
const activeTab = ref('qa')

const lessons = computed(() => learn.value?.chapters.flatMap((chapter) => chapter.lessons) ?? [])
const isMedia = computed(
  () =>
    lesson.value?.type === LmsLessonTypeEnum.VIDEO ||
    lesson.value?.type === LmsLessonTypeEnum.AUDIO
)
const canViewPlan = computed(() => checkPermi(['lms:portal-plan:query'])) // 是否有“我的计划”菜单
const canViewCourse = computed(() => checkPermi(['lms:portal-course:query'])) // 是否有“我的课程”菜单

/** 加载学习信息 */
async function getDetail() {
  if (!enrollmentId) {
    return
  }
  loading.value = true
  try {
    learn.value = await getLearn(enrollmentId)
    loadFailed.value = false
  } catch (error) {
    // 课程未解锁、已退课或已退班时，展示无法学习的提示页
    loadFailed.value = !learn.value
    throw error
  } finally {
    loading.value = false
  }
}

/** 选择课时 */
async function handleSelect(id: number) {
  const target = lessons.value.find((item) => item.id === id)
  if (!enrollmentId || !target || id === lessonId.value) {
    return
  }
  if (target.locked) {
    message.warning('请先完成前面的课时')
    return
  }
  // 离开当前课时前上报进度，并清空累计，避免计入新课时
  flushProgress()
  pending.position = 0
  pending.watchedSeconds = 0
  lessonId.value = id
  lesson.value = undefined
  lessonLoading.value = true
  try {
    lesson.value = await getLearnLesson(enrollmentId, id)
  } catch (error) {
    // 加载失败时取消选中，允许再次点击该课时重试
    if (lessonId.value === id) {
      lessonId.value = undefined
    }
    throw error
  } finally {
    lessonLoading.value = false
  }
}

// ========== 学习进度上报 ==========

const pending = { position: 0, watchedSeconds: 0 } // 当前课时尚未上报的播放位置与观看时长，单位：秒

/** 累计正常播放的观看时长与播放位置 */
function handlePlay(seconds: number, watchedSeconds: number) {
  pending.position = Math.min(Math.floor(seconds), lesson.value?.duration ?? 0)
  pending.watchedSeconds += watchedSeconds
}

/** 上报当前课时的学习进度 */
async function flushProgress() {
  const id = lesson.value?.id
  const watchedSeconds = Math.round(pending.watchedSeconds)
  if (!enrollmentId || !id || watchedSeconds <= 0) {
    return
  }
  // 发送前先扣减，请求期间新增的时长留到下次上报
  pending.watchedSeconds -= watchedSeconds
  let data: LmsPortalHeartbeatRespVO
  try {
    data = await sendHeartbeat({
      enrollmentId,
      lessonId: id,
      position: pending.position,
      watchedSeconds
    })
  } catch (error) {
    console.error(error)
    // 上报失败且未切换课时的，退回时长，下次补报
    if (lesson.value?.id === id) {
      pending.watchedSeconds += watchedSeconds
    }
    return
  }
  await updateProgress(id, data.progress, data.finished, data.enrollmentProgress)
}

/** 更新大纲中的课时进度，新完成时刷新大纲以解锁后面的课时 */
async function updateProgress(
  id: number,
  progress: number,
  finished: boolean,
  enrollmentProgress?: number
) {
  const target = lessons.value.find((item) => item.id === id)
  if (!target || !learn.value) {
    return
  }
  const newlyFinished = finished && !target.finished
  target.progress = progress
  target.finished = finished
  learn.value.progress = enrollmentProgress ?? learn.value.progress
  if (lesson.value?.id === id) {
    lesson.value.progress = progress
    lesson.value.finished = finished
  }
  if (newlyFinished) {
    message.success(`课时“${target.name}”已完成`)
    await getDetail()
  }
}

useIntervalFn(flushProgress, HEARTBEAT_INTERVAL)

/** 完成 PDF、图文或外链课时 */
async function handleComplete() {
  const id = lesson.value?.id
  if (!enrollmentId || !id) {
    return
  }
  lessonLoading.value = true
  try {
    await completeLesson({ enrollmentId, lessonId: id })
    await updateProgress(id, 100, true)
  } finally {
    lessonLoading.value = false
  }
}

/** 关闭当前标签页并返回来源页；直接打开链接、没有来源页时，进入有权限的学习中心页面 */
function handleClose() {
  delView(unref(currentRoute))
  // vue-router 会在 state.back 记录站内的上一页；history.length 包含站外页面，不能用于判断
  if (window.history.state?.back) {
    back()
  } else if (canViewCourse.value) {
    push({ name: 'LmsPortalCourse' })
  } else if (canViewPlan.value) {
    push({ name: 'LmsPortalPlan' })
  } else if (checkPermi(['lms:portal-catalog:query'])) {
    push({ name: 'LmsPortalCatalog' })
  } else {
    push('/')
  }
}

/** 初始化 */
onMounted(async () => {
  if (!enrollmentId) {
    message.warning('参数错误，选课编号无效')
    handleClose()
    return
  }
  await getDetail()
  // 优先续学最近的课时，否则从第一个未完成的课时开始
  const available = lessons.value.filter((item) => !item.locked)
  const target =
    available.find((item) => item.id === learn.value?.lastLessonId) ??
    available.find((item) => !item.finished) ??
    available[0]
  if (target) {
    await handleSelect(target.id)
  }
})
onBeforeUnmount(flushProgress)
</script>

<template>
  <ContentWrap v-if="loadFailed">
    <ElResult icon="warning" title="暂时无法学习该课程">
      <template #sub-title>请确认未退课或退班，并已完成前面的必修课程</template>
      <template #extra>
        <ElButton type="primary" @click="handleClose">返 回</ElButton>
        <ElButton v-if="canViewPlan" @click="push({ name: 'LmsPortalPlan' })">
          查看我的计划
        </ElButton>
        <ElButton v-if="canViewCourse" @click="push({ name: 'LmsPortalCourse' })">
          查看我的课程
        </ElButton>
      </template>
    </ElResult>
  </ContentWrap>
  <ElRow v-else-if="enrollmentId" :gutter="16">
    <ElCol :md="17" :xs="24">
      <!-- 课时内容 -->
      <ContentWrap>
        <div v-loading="lessonLoading" class="min-h-400px" data-testid="lms-learn-player">
          <template v-if="lesson">
            <div class="mb-16px flex items-center justify-between gap-8px">
              <h3 class="text-16px font-bold">{{ lesson.name }}</h3>
              <ElTag :type="lesson.finished ? 'success' : 'info'">
                {{ lesson.finished ? '已完成' : isMedia ? `已学 ${lesson.progress}%` : '未完成' }}
              </ElTag>
            </div>
            <LessonViewer
              :key="lesson.id"
              :allow-drag="learn?.allowDrag"
              :allow-speed="learn?.allowSpeed"
              :content="lesson.content"
              :name="lesson.name"
              :reached-position="lesson.maxWatchedPosition"
              :start-position="lesson.lastPosition"
              :type="lesson.type"
              :url="lesson.url"
              @ended="flushProgress"
              @pause="flushProgress"
              @play="handlePlay"
            />
            <p v-if="isMedia" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
              学习进度每 {{ HEARTBEAT_INTERVAL / 1000 }} 秒同步一次，观看达到 90% 自动完成
            </p>
            <HomeworkPanel
              v-else-if="lesson.type === LmsLessonTypeEnum.HOMEWORK"
              :key="`homework-${lesson.id}`"
              :enrollment-id="enrollmentId"
              :lesson-id="lesson.id"
              class="mt-16px"
            />
            <div v-else-if="!lesson.finished" class="mt-16px text-center">
              <ElButton type="primary" @click="handleComplete">我已学完</ElButton>
            </div>
          </template>
          <ElEmpty v-else-if="!lessonLoading && !loading" description="暂无可学习的课时" />
        </div>
      </ContentWrap>
      <!-- 答疑与附件 -->
      <ContentWrap v-if="learn">
        <ElTabs v-model="activeTab" data-testid="lms-learn-tabs">
          <ElTabPane label="课程答疑" name="qa">
            <QaPanel :enrollment-id="enrollmentId" :lesson-id="lessonId" />
          </ElTabPane>
          <ElTabPane :label="`课程附件（${learn.attachments?.length ?? 0}）`" name="attachment">
            <AttachmentList v-if="learn.attachments?.length" :files="learn.attachments" />
            <ElEmpty v-else :image-size="60" description="暂无附件" />
          </ElTabPane>
        </ElTabs>
      </ContentWrap>
    </ElCol>
    <!-- 课程目录 -->
    <ElCol :md="7" :xs="24">
      <ContentWrap>
        <div v-loading="loading" data-testid="lms-learn-catalog">
          <h3 class="mb-8px text-16px font-bold">{{ learn?.courseName }}</h3>
          <ElProgress :percentage="learn?.progress ?? 0" class="mb-16px" />
          <div v-for="chapter in learn?.chapters" :key="chapter.id" class="mb-12px">
            <div class="mb-6px font-bold">{{ chapter.name }}</div>
            <div
              v-for="item in chapter.lessons"
              :key="item.id"
              :class="{
                'bg-[var(--el-color-primary-light-9)]': item.id === lessonId,
                'cursor-not-allowed opacity-60': item.locked
              }"
              class="flex cursor-pointer items-center gap-8px rounded-4px p-8px hover:bg-[var(--el-fill-color-light)]"
              @click="handleSelect(item.id)"
            >
              <Icon v-if="item.locked" icon="ep:lock" />
              <Icon
                v-else-if="item.finished"
                color="var(--el-color-success)"
                icon="ep:circle-check-filled"
              />
              <Icon v-else icon="ep:video-play" />
              <span class="flex-1 truncate">{{ item.name }}</span>
              <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="item.type" />
            </div>
          </div>
        </div>
      </ContentWrap>
    </ElCol>
  </ElRow>
</template>
