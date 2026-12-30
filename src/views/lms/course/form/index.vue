<!-- 课程编排页 -->
<script lang="ts" setup>
import type { AllowDropType, NodeDropType, RenderContentContext, TreeInstance } from 'element-plus'

import type { LmsCourseRespVO } from '@/api/lms/course'

import { getCourse, previewEnrollCourse, updateCourseOutlineSort } from '@/api/lms/course'
import { deleteChapter, getChapterList } from '@/api/lms/course/chapter'
import { deleteLesson } from '@/api/lms/course/lesson'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import LessonWatchDialog from '@/views/lms/study/archive/modules/lesson-watch-dialog.vue'

import ChapterForm from '../modules/chapter-form.vue'
import LessonForm from '../modules/lesson-form.vue'

defineOptions({ name: 'LmsCourseForm' })

type TreeNode = RenderContentContext['node']

/** 大纲节点：章节与课时的编号可能相同，使用带类型前缀的 key 区分 */
interface OutlineNode {
  key: string // 节点标识
  id: number // 章节或课时编号
  name: string // 名称
  type?: number // 课时类型，章节为空
  published?: boolean // 课时是否发布，章节为空
  preview?: boolean // 课时是否允许试看，章节为空
  children?: OutlineNode[] // 课时列表，课时为空
}

const message = useMessage()
const { push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const courseId = parseId(useRoute().query.id)
const defaultProps = { label: 'name', children: 'children' } // 大纲树的字段映射

const loading = ref(false)
const course = ref<LmsCourseRespVO>()
const outline = ref<OutlineNode[]>([])
const sortChanged = ref(false) // 是否有未保存的排序
const studentViewLoading = ref(false)
const currentLesson = ref<{ id?: number; chapterId: number }>() // 正在编辑的课时
const treeRef = ref<TreeInstance>()
const chapterFormRef = ref<InstanceType<typeof ChapterForm>>()
const lessonWatchRef = ref<InstanceType<typeof LessonWatchDialog>>()

/** 加载课程大纲 */
async function getOutline() {
  if (!courseId) {
    return
  }
  loading.value = true
  try {
    // TODO @AI：是不是可以尽量 ... 减少这种赋值呢？agents md 加下噢；
    const chapters = await getChapterList(courseId)
    outline.value = chapters.map((chapter) => ({
      key: `chapter-${chapter.id}`,
      id: chapter.id,
      name: chapter.name,
      children: chapter.lessons.map((lesson) => ({
        key: `lesson-${lesson.id}`,
        id: lesson.id,
        name: lesson.name,
        type: lesson.type,
        published: lesson.published,
        preview: lesson.preview
      }))
    }))
    sortChanged.value = false
  } finally {
    loading.value = false
  }
}

/** 章节只能在根级排序，课时只能放在章节内 */
function allowDrop(dragging: TreeNode, drop: TreeNode, type: AllowDropType) {
  const dragChapter = !!dragging.data.children
  const dropChapter = !!drop.data.children
  if (dragChapter) {
    return dropChapter && type !== 'inner'
  }
  return dropChapter ? type === 'inner' : type !== 'inner'
}

/** 拖动结束，标记排序待保存 */
function handleDrop(_dragging: TreeNode, _drop: TreeNode, type: NodeDropType) {
  if (type !== 'none') {
    sortChanged.value = true
  }
}

/** 有未保存的排序时，先提示保存，避免刷新大纲后丢失 */
function checkSortSaved() {
  if (sortChanged.value) {
    message.warning('大纲顺序有调整，请先保存排序')
    return false
  }
  return true
}

/** 保存大纲排序 */
async function handleSaveSort() {
  if (!courseId) {
    return
  }
  loading.value = true
  try {
    await updateCourseOutlineSort({
      courseId,
      chapters: outline.value.map((chapter) => ({
        id: chapter.id,
        lessonIds: chapter.children!.map((lesson) => lesson.id)
      }))
    })
    message.success('保存成功')
    // 正在编辑的课时可能已拖到其它章节，同步章节编号，避免保存课时时被移回原章节
    const current = currentLesson.value
    const chapter = outline.value.find((item) =>
      item.children!.some((lesson) => lesson.id === current?.id)
    )
    if (current && chapter) {
      currentLesson.value = { ...current, chapterId: chapter.id }
    }
    await getOutline()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑章节 */
function handleChapterForm(id?: number) {
  if (courseId && checkSortSaved()) {
    chapterFormRef.value?.open(courseId, id)
  }
}

/** 新增课时 */
function handleCreateLesson(chapterId: number) {
  if (checkSortSaved()) {
    treeRef.value?.setCurrentKey(undefined)
    currentLesson.value = { chapterId }
  }
}

/** 点击课时进行编辑 */
function handleNodeClick(data: OutlineNode, node: TreeNode) {
  if (!data.children && checkSortSaved()) {
    currentLesson.value = { id: data.id, chapterId: node.parent!.data.id }
  }
}

/** 删除章节或课时 */
async function handleDelete(data: OutlineNode) {
  if (!checkSortSaved()) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  if (data.children) {
    await deleteChapter(data.id)
  } else {
    await deleteLesson(data.id)
  }
  message.success('删除成功')
  // 正在编辑的课时已删除，或正在被删除的章节中新增课时，关闭右侧表单
  const current = currentLesson.value
  if (current && (data.children ? current.chapterId === data.id : current.id === data.id)) {
    currentLesson.value = undefined
  }
  await getOutline()
}

/** 课时保存成功 */
async function handleLessonSuccess(id: number) {
  await getOutline()
  if (currentLesson.value) {
    currentLesson.value = { ...currentLesson.value, id }
  }
  await nextTick()
  treeRef.value?.setCurrentKey(`lesson-${id}`)
}

/** 课时加载失败，关闭右侧表单 */
function handleLessonClose() {
  currentLesson.value = undefined
}

/** 查看正在编辑课时的全员观看记录 */
function handleLessonWatch() {
  const lessonId = currentLesson.value?.id
  if (!courseId || !lessonId) {
    return
  }
  const lessons = outline.value.flatMap((chapter) => chapter.children ?? [])
  const lessonName = lessons.find((item) => item.id === lessonId)?.name ?? ''
  lessonWatchRef.value?.open({ courseId, lessonId, lessonName, courseName: course.value?.name })
}

/** 进入学员视角试学；有未保存的排序时，先提示保存 */
async function handleStudentView() {
  if (!courseId || !checkSortSaved()) {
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
  const data = await getCourse(courseId)
  if (!data) {
    message.error('课程不存在或已删除')
    handleClose()
    return
  }
  course.value = data
  await getOutline()
})
</script>

<template>
  <ContentWrap>
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-10px">
        <span class="text-16px font-bold">{{ course?.name }}</span>
        <DictTag v-if="course" :type="DICT_TYPE.LMS_COURSE_STATUS" :value="course.status" />
      </div>
      <div>
        <ElButton @click="push({ name: 'LmsCoursePreview', query: { id: courseId } })">
          <Icon class="mr-5px" icon="ep:view" />
          预览
        </ElButton>
        <ElButton
          :loading="studentViewLoading"
          data-testid="lms-course-student-view-btn"
          plain
          type="primary"
          @click="handleStudentView"
        >
          <Icon class="mr-5px" icon="ep:user" />
          学员视角试学
        </ElButton>
      </div>
    </div>
  </ContentWrap>
  <ElRow :gutter="16">
    <!-- 大纲 -->
    <ElCol :md="9" :xs="24">
      <ContentWrap>
        <div class="mb-12px flex items-center justify-between">
          <ElButton
            v-hasPermi="['lms:course:update']"
            plain
            type="primary"
            @click="handleChapterForm()"
          >
            <Icon class="mr-5px" icon="ep:plus" />
            新增章节
          </ElButton>
          <ElButton
            v-hasPermi="['lms:course:update']"
            :disabled="!sortChanged"
            data-testid="lms-outline-save"
            type="primary"
            @click="handleSaveSort"
          >
            保存排序
          </ElButton>
        </div>
        <div v-loading="loading" data-testid="lms-outline-tree">
          <ElTree
            ref="treeRef"
            :allow-drop="allowDrop"
            :data="outline"
            :expand-on-click-node="false"
            :props="defaultProps"
            default-expand-all
            draggable
            empty-text="暂无章节，请先新增章节"
            highlight-current
            node-key="key"
            @node-click="handleNodeClick"
            @node-drop="handleDrop"
          >
            <template #default="{ data }">
              <div class="flex min-w-0 flex-1 items-center justify-between pr-4px">
                <span class="flex min-w-0 items-center gap-6px">
                  <DictTag
                    v-if="!data.children"
                    :type="DICT_TYPE.LMS_LESSON_TYPE"
                    :value="data.type"
                  />
                  <span :class="{ 'font-bold': data.children }" :title="data.name" class="truncate">
                    {{ data.name }}
                  </span>
                  <ElTag
                    v-if="data.published === false"
                    class="shrink-0"
                    data-testid="lms-outline-draft-tag"
                    size="small"
                    type="info"
                  >
                    草稿
                  </ElTag>
                  <ElTag
                    v-if="data.preview"
                    class="shrink-0"
                    data-testid="lms-outline-preview-tag"
                    size="small"
                    type="success"
                  >
                    试看
                  </ElTag>
                </span>
                <span v-hasPermi="['lms:course:update']" class="shrink-0" @click.stop>
                  <template v-if="data.children">
                    <ElButton link type="primary" @click="handleCreateLesson(data.id)">
                      加课时
                    </ElButton>
                    <ElButton link type="primary" @click="handleChapterForm(data.id)">
                      编辑
                    </ElButton>
                  </template>
                  <ElButton link type="danger" @click="handleDelete(data)">删除</ElButton>
                </span>
              </div>
            </template>
          </ElTree>
        </div>
      </ContentWrap>
    </ElCol>
    <!-- 课时 -->
    <ElCol :md="15" :xs="24">
      <ContentWrap data-testid="lms-lesson-form">
        <div
          v-if="currentLesson?.id && checkPermi(['lms:study-archive:query'])"
          class="mb-12px flex justify-end"
        >
          <ElButton
            data-testid="lms-lesson-watch-btn"
            link
            type="primary"
            @click="handleLessonWatch"
          >
            <Icon class="mr-5px" icon="ep:data-line" />
            观看记录
          </ElButton>
        </div>
        <LessonForm
          v-if="currentLesson && courseId"
          :id="currentLesson.id"
          :key="currentLesson.id ?? `new-${currentLesson.chapterId}`"
          :chapter-id="currentLesson.chapterId"
          :course-id="courseId"
          :sort-changed="sortChanged"
          @close="handleLessonClose"
          @success="handleLessonSuccess"
        />
        <ElEmpty v-else description="请在左侧选择课时，或在章节中新增课时" />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗：新增/修改章节 -->
  <ChapterForm ref="chapterFormRef" @success="getOutline" />
  <!-- 详情弹窗：课时观看记录 -->
  <LessonWatchDialog ref="lessonWatchRef" />
</template>
