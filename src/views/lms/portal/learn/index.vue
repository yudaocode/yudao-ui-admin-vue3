<!-- 课时学习页 -->
<script lang="ts" setup>
import type { LmsFileRespVO } from '@/api/lms/file'
import type {
  LmsPortalHeartbeatRespVO,
  LmsPortalLearnRespVO,
  LmsPortalLessonRespVO
} from '@/api/lms/portal/learn'
import type { LmsPortalNoteRespVO } from '@/api/lms/portal/note'

import { useIntervalFn } from '@vueuse/core'

import { resetCoursePreview } from '@/api/lms/course'
import {
  completeLesson,
  getLearn,
  getLearnLesson,
  recordAttachmentDownload,
  sendHeartbeat
} from '@/api/lms/portal/learn'
import { createNote, getNoteList } from '@/api/lms/portal/note'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE, LmsEnrollmentStatusEnum, LmsLessonTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { AttachmentList } from '@/views/lms/components'
import { LessonViewer } from '@/views/lms/course/components'

import FinishCard from './modules/finish-card.vue'
import HomeworkPanel from './modules/homework-panel.vue'
import NotePanel from './modules/note-panel.vue'
import QaPanel from './modules/qa-panel.vue'

defineOptions({ name: 'LmsPortalLearn' })

const HEARTBEAT_INTERVAL = 30_000 // 心跳间隔，单位：毫秒
const AUTO_NEXT_SECONDS = 5 // 播完后自动连播下一节的倒计时，单位：秒
const DWELL_FLUSH_SECONDS = 15 // 停留计时的上报间隔，单位：秒
const PDF_PAGE_DEBOUNCE = 300 // PDF 翻页后延迟上报页码，单位：毫秒

const message = useMessage()
const { back, push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const userStore = useUserStore()
const route = useRoute()
const enrollmentId = parseId(route.query.id) // 选课编号，参数无效时为空
let targetLessonId = parseId(route.query.lessonId) // 检索直达的课时编号，首次进入时优先定位，使用后清空

const loading = ref(false)
const lessonLoading = ref(false)
const loadFailed = ref(false)
const learn = ref<LmsPortalLearnRespVO>()
const lessonId = ref<number>()
const lesson = ref<LmsPortalLessonRespVO>()
const activeTab = ref('qa')

const lessons = computed(() => learn.value?.chapters.flatMap((chapter) => chapter.lessons) ?? [])
const nextLesson = computed(() => {
  const index = lessons.value.findIndex((item) => item.id === lessonId.value)
  return index >= 0 ? lessons.value[index + 1] : undefined
}) // 当前课时的下一节，可跨章节；已是最后一节时为空
const isMedia = computed(
  () =>
    lesson.value?.type === LmsLessonTypeEnum.VIDEO ||
    lesson.value?.type === LmsLessonTypeEnum.AUDIO
)
const isDwellLesson = computed(
  () =>
    lesson.value?.type === LmsLessonTypeEnum.PDF ||
    lesson.value?.type === LmsLessonTypeEnum.ARTICLE ||
    lesson.value?.type === LmsLessonTypeEnum.LINK
) // 是否为按停留时长计时的课时
const canViewPlan = computed(() => checkPermi(['lms:portal-plan:query'])) // 是否有“我的计划”菜单
const canViewCourse = computed(() => checkPermi(['lms:portal-course:query'])) // 是否有“我的课程”菜单
const watermarkText = computed(() => {
  const { id, nickname } = userStore.getUser
  const userNo = id ? `#${id}` : ''
  return nickname && userNo ? `${nickname}（${userNo}）` : nickname || userNo
}) // 视频水印：学员昵称与用户编号，防止录屏外传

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

/** 选择课时；仅自动连播时，进入后自动播放 */
async function handleSelect(id: number, autoplay = false) {
  const target = lessons.value.find((item) => item.id === id)
  if (!enrollmentId || !target || id === lessonId.value) {
    return
  }
  if (target.locked) {
    message.warning('请先完成前面的课时')
    return
  }
  cancelAutoNext()
  autoPlayNext.value = autoplay
  // 离开当前课时前上报进度与待保存的页码，并清空累计，避免计入新课时
  flushProgress(cancelPdfPageTimer())
  pending.position = 0
  pending.watchedSeconds = 0
  lessonId.value = id
  lesson.value = undefined
  lessonLoading.value = true
  try {
    const data = await getLearnLesson(enrollmentId, id)
    lesson.value = data
    if (isDwellLesson.value) {
      initDwell(data)
    }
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

const pending = { position: 0, watchedSeconds: 0 } // 当前课时尚未上报的播放位置（PDF 为页码）与观看或停留时长，单位：秒
let flushing: Promise<unknown> = Promise.resolve() // 进行中的上报，播完时需等待其完成

/** 累计正常播放的观看时长与播放位置 */
function handlePlay(seconds: number, watchedSeconds: number) {
  // 倒计时期间重新播放，不再自动连播
  if (autoNextSeconds.value > 0) {
    cancelAutoNext()
  }
  pending.position = Math.min(Math.floor(seconds), lesson.value?.duration ?? 0)
  pending.watchedSeconds += watchedSeconds
}

/** 上报当前课时的学习进度，并等待之前未完成的上报；force 为 true 时没有新增时长也上报 */
async function flushProgress(force = false) {
  flushing = Promise.allSettled([flushing, reportProgress(force)])
  await flushing
}

/** 发送学习心跳，并更新课时进度 */
async function reportProgress(force: boolean) {
  const id = lesson.value?.id
  const watchedSeconds = Math.round(pending.watchedSeconds)
  if (!enrollmentId || !id || (watchedSeconds <= 0 && !force)) {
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
    // 先同步最后几秒的停留时长与页码，确保服务端完课校验通过
    await flushProgress(cancelPdfPageTimer())
    await completeLesson({ enrollmentId, lessonId: id })
    await updateProgress(id, 100, true)
  } finally {
    lessonLoading.value = false
  }
}

/** 提交即完课的作业提交后，刷新课时完成状态与大纲，解锁后面的课时 */
async function handleHomeworkSubmitted() {
  const id = lesson.value?.id
  if (!enrollmentId || !id) {
    return
  }
  const [data] = await Promise.all([getLearnLesson(enrollmentId, id), getDetail()])
  // 仅刷新完成状态，避免覆盖期间切换的课时
  if (lesson.value?.id === id) {
    lesson.value.progress = data.progress
    lesson.value.finished = data.finished
  }
}

// ========== PDF、图文、外链停留计时 ==========

const dwellSeconds = ref(0) // 已有效停留的秒数
const requiredDwell = ref(0) // 最低停留秒数，0 表示不限制
const remainingDwell = computed(() => Math.max(requiredDwell.value - dwellSeconds.value, 0))
let pdfPageTimer: ReturnType<typeof setTimeout> | undefined // 翻页后延迟上报页码的定时器

/** 进入课时时恢复已停留时长，并上报初始心跳，开始服务端计时 */
function initDwell(data: LmsPortalLessonRespVO) {
  dwellSeconds.value = data.effectiveDuration ?? 0
  requiredDwell.value = data.duration ?? 0
  // 翻页前沿用上次页码，避免覆盖已有的续读位置
  pending.position = data.lastPosition ?? 0
  flushProgress(true)
}

/** PDF 翻页后延迟上报页码；没有新增停留时长也保存，离开后再进入可续读 */
function handlePdfPageChange(page: number) {
  pending.position = page
  cancelPdfPageTimer()
  pdfPageTimer = setTimeout(() => {
    pdfPageTimer = undefined
    flushProgress(true)
  }, PDF_PAGE_DEBOUNCE)
}

/** 取消待上报的页码；有待上报时返回 true，由调用方立即上报 */
function cancelPdfPageTimer() {
  if (!pdfPageTimer) {
    return false
  }
  clearTimeout(pdfPageTimer)
  pdfPageTimer = undefined
  return true
}

/** 页面可见时每秒累计停留时长，切屏暂停；每隔一段时间及计满时上报 */
useIntervalFn(() => {
  const current = lesson.value
  if (!current || current.finished || !isDwellLesson.value || remainingDwell.value <= 0) {
    return
  }
  if (document.hidden) {
    return
  }
  dwellSeconds.value++
  pending.watchedSeconds++
  if (remainingDwell.value === 0 || dwellSeconds.value % DWELL_FLUSH_SECONDS === 0) {
    flushProgress()
  }
}, 1000)

// ========== 自动连播 ==========

const autoNextSeconds = ref(0) // 自动连播剩余秒数，大于 0 时展示倒计时
const autoPlayNext = ref(false) // 当前课时是否由自动连播进入
let unmounted = false // 页面已卸载时，不再开始倒计时

const { pause: pauseAutoNext, resume: resumeAutoNext } = useIntervalFn(
  () => {
    autoNextSeconds.value--
    if (autoNextSeconds.value <= 0) {
      handlePlayNext(true)
    }
  },
  1000,
  { immediate: false }
)

/** 取消自动连播 */
function cancelAutoNext() {
  pauseAutoNext()
  autoNextSeconds.value = 0
}

/** 进入下一节 */
async function handlePlayNext(autoplay = false) {
  cancelAutoNext()
  if (nextLesson.value) {
    await handleSelect(nextLesson.value.id, autoplay)
  }
}

/** 音视频播完，先上报进度以解锁后面的课时，再开始连播倒计时 */
async function handleMediaEnded() {
  const currentId = lesson.value?.id
  await flushProgress()
  if (unmounted || lesson.value?.id !== currentId) {
    return
  }
  if (!nextLesson.value || nextLesson.value.locked) {
    return
  }
  autoNextSeconds.value = AUTO_NEXT_SECONDS
  resumeAutoNext()
}

/** 选择开始学习的课时：优先定位检索直达的课时，其次续学最近的课时，否则从第一个未完成的课时开始 */
async function selectStartLesson() {
  const available = lessons.value.filter((item) => !item.locked)
  if (targetLessonId && !available.some((item) => item.id === targetLessonId)) {
    if (lessons.value.some((item) => item.id === targetLessonId)) {
      message.warning('该课时尚未解锁，请先完成前面的课时')
    }
    targetLessonId = undefined
  }
  const target =
    available.find((item) => item.id === targetLessonId) ??
    available.find((item) => item.id === learn.value?.lastLessonId) ??
    available.find((item) => !item.finished) ??
    available[0]
  targetLessonId = undefined
  if (target) {
    await handleSelect(target.id)
  }
}

// ========== 学员视角试学 ==========

const resetLoading = ref(false)

/** 重置本人的试学进度与作业，重新从第一节开始体验 */
async function handlePreviewReset() {
  const courseId = learn.value?.courseId
  if (!courseId) {
    return
  }
  try {
    await message.confirm(
      '确认重置当前课程的试学进度与作业提交记录？仅清理本人试学数据，不影响真实学员。'
    )
  } catch {
    return
  }
  resetLoading.value = true
  try {
    // 先上报并等待进行中的进度，避免重置后又写回旧进度
    await flushProgress(cancelPdfPageTimer())
    await resetCoursePreview(courseId)
  } finally {
    resetLoading.value = false
  }
  message.success('已重置体验进度')
  // 清空当前课时与待上报进度，重新加载大纲后从首节开始
  cancelAutoNext()
  pending.position = 0
  pending.watchedSeconds = 0
  lessonId.value = undefined
  lesson.value = undefined
  await getDetail()
  await selectStartLesson()
}

/** 退出学员视角，关闭当前标签页并返回课程预览页 */
function handlePreviewExit() {
  const courseId = learn.value?.courseId
  delView(unref(currentRoute))
  push({ name: 'LmsCoursePreview', query: { id: courseId } })
}

/** 记录附件下载日志；试学不记录，记录失败不影响下载 */
function handleDownloadAttachment(file: LmsFileRespVO) {
  if (!enrollmentId || !file.url || learn.value?.preview) {
    return
  }
  recordAttachmentDownload({ enrollmentId, url: file.url }).catch(() => undefined)
}

// ========== 学习笔记与划词高亮 ==========

const courseNotes = ref<LmsPortalNoteRespVO[]>([]) // 本人在本课程的全部笔记
const activeNoteId = ref<number>() // 点击正文高亮时定位的笔记编号
const viewerRef = ref<InstanceType<typeof LessonViewer>>()
const notePanelRef = ref<InstanceType<typeof NotePanel>>()

const lessonHighlights = computed(() =>
  courseNotes.value.filter((item) => item.lessonId === lesson.value?.id && item.quoteText)
) // 当前课时正文中的划词高亮

/** 加载全课笔记；试学不加载 */
async function loadNotes() {
  if (!learn.value || learn.value.preview) {
    return
  }
  courseNotes.value = await getNoteList(learn.value.courseId)
}

/** 读取当前播放位置，供笔记关联时间点 */
function getViewerTime() {
  return viewerRef.value?.getCurrentTime() ?? 0
}

/** 划词新增高亮；需要记笔记时，带上摘录切到笔记面板 */
async function handleHighlightCreate(payload: {
  quoteText: string
  color: string
  withNote: boolean
}) {
  const id = lesson.value?.id
  if (!enrollmentId || !id) {
    return
  }
  if (payload.withNote) {
    activeTab.value = 'note'
    await notePanelRef.value?.startQuoteDraft(payload.quoteText, payload.color)
    return
  }
  await createNote({
    enrollmentId,
    lessonId: id,
    quoteText: payload.quoteText,
    color: payload.color
  })
  message.success('已添加高亮')
  await loadNotes()
}

/** 点击正文高亮，切到笔记面板并定位对应笔记 */
async function handleHighlightClick(noteId: number) {
  activeTab.value = 'note'
  activeNoteId.value = noteId
  await nextTick()
  await notePanelRef.value?.locateNote(noteId)
}

/** 笔记时间点回跳；其他课时的笔记，先切换课时再从该位置起播 */
async function handleNoteSeek(seconds: number, noteLessonId: number) {
  if (noteLessonId === lessonId.value) {
    viewerRef.value?.seekTo(seconds)
    return
  }
  await handleSelect(noteLessonId)
  if (lesson.value?.id === noteLessonId) {
    lesson.value.lastPosition = seconds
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
  await Promise.all([selectStartLesson(), loadNotes()])
})
onBeforeUnmount(() => {
  unmounted = true
  cancelAutoNext()
  flushProgress(cancelPdfPageTimer())
})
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
    <!-- 学员视角试学控制条 -->
    <ElCol v-if="learn?.preview" :span="24">
      <div
        class="mb-16px flex flex-wrap items-center justify-between gap-12px rounded-8px border border-[var(--el-color-warning-light-5)] bg-[var(--el-color-warning-light-9)] px-16px py-10px"
        data-testid="lms-student-view-bar"
      >
        <div class="flex min-w-0 flex-1 items-center gap-8px">
          <Icon class="shrink-0" color="var(--el-color-warning)" icon="ep:view" />
          <span class="shrink-0 font-bold">学员视角仿真试学</span>
          <span class="text-13px text-[var(--el-text-color-secondary)]">
            体验真实学员的顺序解锁、进度上报与作业提交，数据完全隔离，不计入学分、证书与统计报表
          </span>
        </div>
        <div class="shrink-0">
          <ElButton
            :loading="resetLoading"
            data-testid="lms-student-view-reset-btn"
            plain
            type="warning"
            @click="handlePreviewReset"
          >
            重置体验进度
          </ElButton>
          <ElButton data-testid="lms-student-view-exit-btn" @click="handlePreviewExit">
            退出学员视角
          </ElButton>
        </div>
      </div>
    </ElCol>
    <ElCol :md="17" :xs="24">
      <!-- 结课总览：已完课且非试学时展示 -->
      <FinishCard
        v-if="learn && !learn.preview && learn.status === LmsEnrollmentStatusEnum.FINISHED"
        :learn="learn"
        @acknowledged="getDetail"
      />
      <!-- 课时内容 -->
      <ContentWrap>
        <div v-loading="lessonLoading" class="min-h-400px" data-testid="lms-learn-player">
          <template v-if="lesson">
            <div class="mb-16px flex items-center justify-between gap-8px">
              <h3 class="flex-1 text-16px font-bold">{{ lesson.name }}</h3>
              <ElTag :type="lesson.finished ? 'success' : 'info'">
                {{ lesson.finished ? '已完成' : isMedia ? `已学 ${lesson.progress}%` : '未完成' }}
              </ElTag>
              <ElButton
                v-if="nextLesson && !nextLesson.locked"
                :title="nextLesson.name"
                data-testid="lms-learn-next-btn"
                link
                type="primary"
                @click="handlePlayNext()"
              >
                下一节
                <Icon class="ml-5px" icon="ep:arrow-right" />
              </ElButton>
            </div>
            <LessonViewer
              :key="lesson.id"
              ref="viewerRef"
              :allow-drag="learn?.allowDrag"
              :allow-speed="learn?.allowSpeed"
              :autoplay="autoPlayNext"
              :content="lesson.content"
              :enable-highlight="!learn?.preview"
              :highlights="lessonHighlights"
              :name="lesson.name"
              :reached-position="lesson.maxWatchedPosition"
              :start-position="lesson.lastPosition"
              :type="lesson.type"
              :url="lesson.url"
              :watermark-text="watermarkText"
              enable-pdf-resume
              single-play
              @ended="handleMediaEnded"
              @highlight-click="handleHighlightClick"
              @highlight-create="handleHighlightCreate"
              @pause="flushProgress()"
              @pdf-page="handlePdfPageChange"
              @play="handlePlay"
            />
            <!-- 自动连播倒计时 -->
            <div
              v-if="autoNextSeconds > 0 && nextLesson"
              class="mt-8px flex items-center gap-8px rounded-4px bg-[var(--el-color-primary-light-9)] px-12px py-8px text-14px"
              data-testid="lms-learn-auto-next"
            >
              <Icon color="var(--el-color-primary)" icon="ep:video-play" />
              <span class="min-w-0 flex-1 break-words">
                本节已播完，{{ autoNextSeconds }} 秒后自动播放下一节：{{ nextLesson.name }}
              </span>
              <div class="shrink-0">
                <ElButton size="small" type="primary" @click="handlePlayNext(true)">
                  立即播放
                </ElButton>
                <ElButton size="small" @click="cancelAutoNext">取消</ElButton>
              </div>
            </div>
            <p v-if="isMedia" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
              学习进度每 {{ HEARTBEAT_INTERVAL / 1000 }} 秒同步一次，观看达到 90% 自动完成
            </p>
            <HomeworkPanel
              v-else-if="lesson.type === LmsLessonTypeEnum.HOMEWORK"
              :key="`homework-${lesson.id}`"
              :enrollment-id="enrollmentId"
              :lesson-id="lesson.id"
              class="mt-16px"
              @submitted="handleHomeworkSubmitted"
            />
            <div v-else-if="!lesson.finished" class="mt-16px text-center">
              <ElButton
                :disabled="remainingDwell > 0"
                data-testid="lms-learn-complete-btn"
                type="primary"
                @click="handleComplete"
              >
                {{ remainingDwell > 0 ? `还需学习 ${remainingDwell} 秒后可完课` : '我已学完' }}
              </ElButton>
              <p
                v-if="remainingDwell > 0"
                class="mt-8px text-12px text-[var(--el-text-color-secondary)]"
                data-testid="lms-learn-dwell-hint"
              >
                本节要求最低停留学习 {{ requiredDwell }} 秒（当前已学习 {{ dwellSeconds }}
                秒，切屏暂停计时）
              </p>
            </div>
          </template>
          <ElEmpty v-else-if="!lessonLoading && !loading" description="暂无可学习的课时" />
        </div>
      </ContentWrap>
      <!-- 答疑与附件 -->
      <ContentWrap v-if="learn">
        <ElTabs v-model="activeTab" data-testid="lms-learn-tabs">
          <ElTabPane label="课程答疑" name="qa">
            <!-- 试学不发布答疑，避免污染真实课程讨论区 -->
            <ElEmpty
              v-if="learn.preview"
              :image-size="64"
              description="学员视角试学模式不支持发布答疑，避免污染真实课程讨论区"
            />
            <QaPanel v-else :enrollment-id="enrollmentId" :lesson-id="lessonId" />
          </ElTabPane>
          <ElTabPane :label="`课程附件（${learn.attachments?.length ?? 0}）`" name="attachment">
            <AttachmentList
              v-if="learn.attachments?.length"
              :files="learn.attachments"
              @download="handleDownloadAttachment"
            />
            <ElEmpty v-else :image-size="60" description="暂无附件" />
          </ElTabPane>
          <ElTabPane label="我的笔记" name="note">
            <!-- 试学不记笔记，数据与真实学员隔离 -->
            <ElEmpty
              v-if="learn.preview"
              :image-size="64"
              description="学员视角试学模式不支持记笔记"
            />
            <NotePanel
              v-else
              ref="notePanelRef"
              :active-note-id="activeNoteId"
              :enrollment-id="enrollmentId"
              :get-current-time="getViewerTime"
              :is-media="isMedia"
              :lesson-id="lessonId"
              :notes="courseNotes"
              @refresh="loadNotes"
              @seek="handleNoteSeek"
            />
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
