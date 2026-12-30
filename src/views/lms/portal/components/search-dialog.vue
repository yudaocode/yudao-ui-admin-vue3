<!-- 学习中心统一检索弹窗：课程、课时正文、培训计划 -->
<script lang="ts" setup>
import type { LmsPortalSearchLessonItemVO, LmsPortalSearchRespVO } from '@/api/lms/portal/catalog'

import { searchPortalCatalog } from '@/api/lms/portal/catalog'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'

/** 关键词高亮切分片段 */
interface HighlightPart {
  text: string // 片段文本
  hit: boolean // 是否命中关键词
}

const MARK_CLASS = 'rounded-2px bg-yellow-200 px-2px' // 关键词高亮样式

defineOptions({ name: 'LmsPortalSearchDialog' })
const emit = defineEmits<{
  'course-detail': [courseId: number]
  'plan-detail': [planId: number]
}>()

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const loading = ref(false)
const keyword = ref('') // 输入框中的关键词
const searchedKeyword = ref('') // 已检索的关键词，用于结果高亮
const result = ref<LmsPortalSearchRespVO>()

const isEmpty = computed(
  () =>
    !result.value ||
    (!result.value.courses.length && !result.value.lessons.length && !result.value.plans.length)
)
const emptyText = computed(() =>
  searchedKeyword.value ? '未检索到相关内容' : '输入关键词，检索课程、课时正文与培训计划'
)

/** 打开检索弹窗，传入关键词时立即检索 */
async function open(initialKeyword?: string) {
  dialogVisible.value = true
  keyword.value = initialKeyword?.trim() ?? ''
  searchedKeyword.value = ''
  result.value = undefined
  if (keyword.value) {
    await handleSearch()
  }
}

/** 检索 */
async function handleSearch() {
  const value = keyword.value.trim()
  if (!value) {
    message.warning('请输入检索关键词')
    return
  }
  loading.value = true
  try {
    result.value = await searchPortalCatalog({ keyword: value })
    searchedKeyword.value = value
  } finally {
    loading.value = false
  }
}

/** 按已检索的关键词切分文本，忽略大小写；按字符串查找，不拼接正则 */
function splitHighlight(text?: string): HighlightPart[] {
  if (!text) {
    return []
  }
  const word = searchedKeyword.value.toLowerCase()
  if (!word) {
    return [{ text, hit: false }]
  }
  const lowerText = text.toLowerCase()
  const parts: HighlightPart[] = []
  let start = 0
  let index = lowerText.indexOf(word)
  while (index !== -1) {
    if (index > start) {
      parts.push({ text: text.slice(start, index), hit: false })
    }
    parts.push({ text: text.slice(index, index + word.length), hit: true })
    start = index + word.length
    index = lowerText.indexOf(word, start)
  }
  if (start < text.length) {
    parts.push({ text: text.slice(start), hit: false })
  }
  return parts
}

/** 课时所属的课程与章节 */
function getLessonPath(item: LmsPortalSearchLessonItemVO) {
  return [item.courseName, item.chapterName].filter(Boolean).join(' / ')
}

/** 查看课程详情 */
function handleCourseClick(courseId: number) {
  dialogVisible.value = false
  emit('course-detail', courseId)
}

/** 点击课时：已选课直达学习页对应课时，未选课查看课程详情 */
function handleLessonClick(item: LmsPortalSearchLessonItemVO) {
  dialogVisible.value = false
  if (item.enrollmentId) {
    push({ name: 'LmsPortalLearn', query: { id: item.enrollmentId, lessonId: item.lessonId } })
  } else {
    emit('course-detail', item.courseId)
  }
}

/** 查看计划详情 */
function handlePlanClick(planId: number) {
  dialogVisible.value = false
  emit('plan-detail', planId)
}

/** 供父组件打开检索弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    data-testid="lms-portal-search-dialog"
    max-height="70vh"
    scroll
    title="学习中心检索"
    width="760"
  >
    <div class="mb-16px flex gap-8px">
      <ElInput
        v-model="keyword"
        clearable
        data-testid="lms-portal-search-input"
        placeholder="搜索课程、课时正文、培训计划..."
        @keyup.enter="handleSearch"
      >
        <template #prefix>
          <Icon icon="ep:search" />
        </template>
      </ElInput>
      <ElButton :loading="loading" type="primary" @click="handleSearch">搜索</ElButton>
    </div>

    <div v-loading="loading" class="min-h-200px">
      <ElEmpty v-if="!loading && isEmpty" :description="emptyText" />
      <template v-if="result">
        <!-- 课程 -->
        <div v-if="result.courses.length" class="mb-16px" data-testid="lms-portal-search-courses">
          <div class="mb-8px font-bold">课程（{{ result.courses.length }}）</div>
          <div
            v-for="item in result.courses"
            :key="item.id"
            class="flex cursor-pointer gap-12px rounded-4px p-8px hover:bg-[var(--el-fill-color-light)]"
            @click="handleCourseClick(item.id)"
          >
            <ElImage :src="item.coverUrl" class="h-54px w-96px shrink-0 rounded-4px" fit="cover">
              <template #error>
                <div
                  class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]"
                >
                  <Icon :size="24" color="var(--el-text-color-placeholder)" icon="ep:reading" />
                </div>
              </template>
            </ElImage>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-6px">
                <span class="truncate font-bold">
                  <template v-for="(part, index) in splitHighlight(item.name)" :key="index">
                    <mark v-if="part.hit" :class="MARK_CLASS">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
                <ElTag v-if="item.enrollmentId" size="small" type="success">已选课</ElTag>
                <ElTag v-if="item.upcoming" size="small" type="warning">预告</ElTag>
              </div>
              <p class="my-4px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ item.introduction }}
              </p>
              <div class="flex gap-12px text-12px text-[var(--el-text-color-secondary)]">
                <span>{{ item.lessonCount }} 课时</span>
                <span>{{ item.credit }} 学分</span>
                <span>{{ item.studentCount }} 人学习</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 课时内容 -->
        <div v-if="result.lessons.length" class="mb-16px" data-testid="lms-portal-search-lessons">
          <div class="mb-8px font-bold">课时内容（{{ result.lessons.length }}）</div>
          <div
            v-for="item in result.lessons"
            :key="item.lessonId"
            class="flex cursor-pointer items-center gap-12px rounded-4px p-8px hover:bg-[var(--el-fill-color-light)]"
            @click="handleLessonClick(item)"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-6px">
                <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="item.lessonType" />
                <span class="truncate font-bold">
                  <template v-for="(part, index) in splitHighlight(item.lessonName)" :key="index">
                    <mark v-if="part.hit" :class="MARK_CLASS">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
                <span
                  v-if="item.duration"
                  class="shrink-0 text-12px text-[var(--el-text-color-secondary)]"
                >
                  {{ formatSeconds(item.duration) }}
                </span>
                <ElTag v-if="!item.enrollmentId && item.preview" size="small" type="success">
                  可试看
                </ElTag>
              </div>
              <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ getLessonPath(item) }}
              </div>
              <p
                v-if="item.snippet"
                class="mt-4px text-12px leading-18px line-clamp-2 text-[var(--el-text-color-regular)]"
              >
                <template v-for="(part, index) in splitHighlight(item.snippet)" :key="index">
                  <mark v-if="part.hit" :class="MARK_CLASS">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
              </p>
            </div>
            <span class="shrink-0 text-12px text-[var(--el-color-primary)]">
              {{ item.enrollmentId ? '直达学习' : '查看课程' }}
            </span>
          </div>
        </div>

        <!-- 培训计划 -->
        <div v-if="result.plans.length" data-testid="lms-portal-search-plans">
          <div class="mb-8px font-bold">培训计划（{{ result.plans.length }}）</div>
          <div
            v-for="item in result.plans"
            :key="item.id"
            class="cursor-pointer rounded-4px p-8px hover:bg-[var(--el-fill-color-light)]"
            @click="handlePlanClick(item.id)"
          >
            <div class="flex items-center gap-6px">
              <DictTag :type="DICT_TYPE.LMS_PLAN_TRAIN_MODE" :value="item.trainMode" />
              <span class="truncate font-bold">
                <template v-for="(part, index) in splitHighlight(item.name)" :key="index">
                  <mark v-if="part.hit" :class="MARK_CLASS">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
              </span>
              <DictTag
                v-if="item.planUserStatus != null"
                :type="DICT_TYPE.LMS_PLAN_USER_STATUS"
                :value="item.planUserStatus"
              />
            </div>
            <p class="my-4px truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ item.description }}
            </p>
            <div class="flex flex-wrap gap-12px text-12px text-[var(--el-text-color-secondary)]">
              <span>{{ formatDateTime(item.startTime) }} 至 {{ formatDateTime(item.endTime) }}</span>
              <span>已报名：{{ item.enrolledCount }} / {{ item.maxCount || '不限' }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>
  </Dialog>
</template>
