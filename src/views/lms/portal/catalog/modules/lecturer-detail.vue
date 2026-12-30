<!-- 选课报名：讲师主页弹窗 -->
<script lang="ts" setup>
import type { LmsLecturerRespVO } from '@/api/lms/lecturer'
import type { LmsPortalCourseRespVO } from '@/api/lms/portal/catalog'

import { getCatalogCoursePage, getCatalogLecturer } from '@/api/lms/portal/catalog'
import { formatSeconds } from '@/utils/date'

defineOptions({ name: 'LmsPortalLecturerDetail' })
const emit = defineEmits<{ 'course-detail': [id: number] }>()

const dialogVisible = ref(false)
const loading = ref(false)
const lecturer = ref<LmsLecturerRespVO>()

const courseLoading = ref(false)
const courseTotal = ref(0)
const courseList = ref<LmsPortalCourseRespVO[]>([])
const courseQueryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  lecturerId: 0
})

/** 打开讲师主页，加载讲师失败时关闭 */
async function open(id: number) {
  lecturer.value = undefined
  courseList.value = []
  courseTotal.value = 0
  courseQueryParams.pageNo = 1
  courseQueryParams.lecturerId = id
  dialogVisible.value = true
  loading.value = true
  try {
    lecturer.value = await getCatalogLecturer(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
  await getCourseList()
}

/** 加载主讲课程 */
async function getCourseList() {
  courseLoading.value = true
  try {
    const data = await getCatalogCoursePage(courseQueryParams)
    courseList.value = data.list
    courseTotal.value = data.total
  } finally {
    courseLoading.value = false
  }
}

/** 查看课程详情 */
function handleSelectCourse(id: number) {
  dialogVisible.value = false
  emit('course-detail', id)
}

/** 供父组件打开讲师主页 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :loading="loading"
    :title="lecturer?.name || '讲师主页'"
    data-testid="lms-lecturer-detail-dialog"
    max-height="70vh"
    scroll
    width="820"
  >
    <template v-if="lecturer">
      <!-- 讲师档案 -->
      <div class="flex items-start gap-16px">
        <ElAvatar :size="64" :src="lecturer.avatar" class="shrink-0">
          {{ lecturer.name.slice(0, 1) }}
        </ElAvatar>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-8px">
            <span class="text-18px font-bold">{{ lecturer.name }}</span>
            <span v-if="lecturer.position" class="text-13px text-[var(--el-text-color-secondary)]">
              {{ lecturer.position }}
            </span>
            <ElTag type="primary">{{ lecturer.courseCount ?? 0 }} 门主讲课程</ElTag>
          </div>
          <p class="mt-8px whitespace-pre-wrap break-words text-13px leading-22px">
            {{ lecturer.introduction || '暂无简介' }}
          </p>
        </div>
      </div>
      <!-- 主讲课程 -->
      <ElDivider content-position="left">主讲课程</ElDivider>
      <div v-loading="courseLoading" class="min-h-120px" data-testid="lms-lecturer-course-list">
        <ElEmpty
          v-if="!courseLoading && !courseList.length"
          :image-size="60"
          description="该讲师暂未发布开放选课的课程"
        />
        <div
          v-for="item in courseList"
          :key="item.id"
          class="mb-8px flex cursor-pointer items-center gap-12px rounded-6px p-8px transition-colors hover:bg-[var(--el-fill-color-light)]"
          @click="handleSelectCourse(item.id)"
        >
          <ElImage :src="item.coverUrl" class="h-60px w-96px shrink-0 rounded-4px" fit="cover">
            <template #error>
              <div class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]">
                <Icon :size="24" color="var(--el-text-color-placeholder)" icon="ep:reading" />
              </div>
            </template>
          </ElImage>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-8px">
              <span :title="item.name" class="truncate font-bold">{{ item.name }}</span>
              <ElTag v-if="item.upcoming" class="shrink-0" size="small" type="warning">
                即将上线
              </ElTag>
              <ElTag v-if="item.enrollmentId" class="shrink-0" size="small" type="success">
                已选课
              </ElTag>
            </div>
            <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
              <template v-if="item.categoryNames?.length">
                {{ item.categoryNames.join('、') }} ·
              </template>
              {{ item.lessonCount }} 课时
              <template v-if="item.totalDuration">
                · 时长 {{ formatSeconds(item.totalDuration) }}
              </template>
              · {{ item.studentCount ?? 0 }} 人学习 · {{ item.credit }} 学分
            </div>
          </div>
          <ElButton class="shrink-0" link type="primary">查看课程</ElButton>
        </div>
        <Pagination
          v-if="courseTotal > courseQueryParams.pageSize"
          v-model:limit="courseQueryParams.pageSize"
          v-model:page="courseQueryParams.pageNo"
          :total="courseTotal"
          @pagination="getCourseList"
        />
      </div>
    </template>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
