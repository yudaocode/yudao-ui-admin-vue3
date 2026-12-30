<!-- 课程预览页，不产生学习记录 -->
<script lang="ts" setup>
import type { LmsCourseRespVO } from '@/api/lms/course'
import type { LmsCourseChapterRespVO } from '@/api/lms/course/chapter'
import type { LmsCourseLessonRespVO } from '@/api/lms/course/lesson'

import { getCourse, previewEnrollCourse } from '@/api/lms/course'
import { getChapterList } from '@/api/lms/course/chapter'
import { getLessonPreview } from '@/api/lms/course/lesson'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils'
import { LessonViewer } from '@/views/lms/course/components'

defineOptions({ name: 'LmsCoursePreview' })

const message = useMessage()
const { push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const courseId = parseId(useRoute().query.id)

const loading = ref(false)
const course = ref<LmsCourseRespVO>()
const chapters = ref<LmsCourseChapterRespVO[]>([])
const lessonId = ref<number>()
const lesson = ref<LmsCourseLessonRespVO>()
const studentViewLoading = ref(false)

/** 选择课时 */
async function handleSelect(id: number) {
  lessonId.value = id
  lesson.value = undefined
  loading.value = true
  try {
    const data = await getLessonPreview(id)
    if (!data) {
      message.warning('课时不存在或已删除')
      return
    }
    lesson.value = data
  } finally {
    loading.value = false
  }
}

/** 进入学员视角试学 */
async function handleStudentView() {
  if (!courseId) {
    return
  }
  studentViewLoading.value = true
  try {
    const previewEnrollmentId = await previewEnrollCourse(courseId)
    await push({ name: 'LmsPortalLearn', query: { id: previewEnrollmentId } })
  } finally {
    studentViewLoading.value = false
  }
}

/** 关闭当前标签页并返回课程列表 */
function handleClose() {
  delView(unref(currentRoute))
  push({ name: 'LmsCourse' })
}

/** 初始化 */
onMounted(async () => {
  if (!courseId) {
    message.warning('参数错误，课程编号无效')
    handleClose()
    return
  }
  loading.value = true
  try {
    const data = await getCourse(courseId)
    if (!data) {
      message.error('课程不存在或已删除')
      handleClose()
      return
    }
    course.value = data
    chapters.value = await getChapterList(courseId)
  } finally {
    loading.value = false
  }
  const firstLesson = chapters.value.flatMap((chapter) => chapter.lessons)[0]
  if (firstLesson) {
    await handleSelect(firstLesson.id)
  }
})
</script>

<template>
  <div class="mb-16px flex items-center gap-12px">
    <ElAlert
      :closable="false"
      :title="`正在预览课程“${course?.name ?? ''}”，不记录学时，不影响学习进度`"
      class="flex-1"
      data-testid="lms-preview-banner"
      show-icon
      type="warning"
    />
    <ElButton
      :loading="studentViewLoading"
      class="shrink-0"
      data-testid="lms-preview-enter-student-view-btn"
      type="primary"
      @click="handleStudentView"
    >
      <Icon class="mr-5px" icon="ep:view" />
      进入学员视角试学
    </ElButton>
  </div>
  <ElRow :gutter="16">
    <ElCol :md="17" :xs="24">
      <ContentWrap>
        <div v-loading="loading" class="min-h-400px" data-testid="lms-preview-player">
          <template v-if="lesson">
            <h3 class="mb-16px text-16px font-bold">{{ lesson.name }}</h3>
            <LessonViewer
              :key="lesson.id"
              :content="lesson.content"
              :name="lesson.name"
              :type="lesson.type"
              :url="lesson.url"
            />
          </template>
          <ElEmpty v-else-if="!loading" description="暂无可预览的课时" />
        </div>
      </ContentWrap>
    </ElCol>
    <ElCol :md="7" :xs="24">
      <ContentWrap title="课程大纲">
        <ElEmpty v-if="!chapters.length" description="暂无章节" />
        <div v-for="chapter in chapters" :key="chapter.id" class="mb-12px">
          <div class="mb-6px font-bold">{{ chapter.name }}</div>
          <div
            v-for="item in chapter.lessons"
            :key="item.id"
            :class="{ 'bg-[var(--el-color-primary-light-9)]': item.id === lessonId }"
            class="flex cursor-pointer items-center gap-8px rounded-4px p-8px hover:bg-[var(--el-fill-color-light)]"
            @click="handleSelect(item.id)"
          >
            <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="item.type" />
            <span class="truncate">{{ item.name }}</span>
          </div>
        </div>
      </ContentWrap>
    </ElCol>
  </ElRow>
</template>
