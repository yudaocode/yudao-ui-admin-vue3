<!-- 我的收藏页 -->
<script lang="ts" setup>
import type { LmsPortalCourseRespVO } from '@/api/lms/portal/catalog'

import { joinCourse } from '@/api/lms/portal/catalog'
import { deleteFavorite, getFavoritePage } from '@/api/lms/portal/favorite'
import { LmsCourseStatusEnum } from '@/utils/constants'

defineOptions({ name: 'LmsPortalFavorite' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsPortalCourseRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20
})
const joiningCourseId = ref<number>() // 正在选课的课程编号
let activated = false // 是否已首次激活；首次进入由 onMounted 加载，避免重复请求

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFavoritePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 取消收藏，当前页最后一条时回到上一页 */
async function handleUnfavorite(item: LmsPortalCourseRespVO) {
  await deleteFavorite(item.id)
  message.success('已取消收藏')
  if (list.value.length === 1 && queryParams.pageNo > 1) {
    queryParams.pageNo--
  }
  await handleRefresh()
}

/** 自主选课 */
async function handleJoin(item: LmsPortalCourseRespVO) {
  joiningCourseId.value = item.id
  try {
    item.enrollmentId = await joinCourse(item.id)
    message.success('选课成功')
  } finally {
    joiningCourseId.value = undefined
  }
}

/** 课程是否可自主选课 */
function canJoin(item: LmsPortalCourseRespVO) {
  return item.status === LmsCourseStatusEnum.PUBLISHED && !item.disableSelfLearning
}

/** 选课状态文案 */
function getStatusText(item: LmsPortalCourseRespVO) {
  if (item.enrollmentId) {
    return '已选课'
  }
  if (canJoin(item)) {
    return '未选课'
  }
  return item.status === LmsCourseStatusEnum.PUBLISHED ? '仅限计划指派' : '已下架'
}

/** 分类与讲师信息 */
function getCourseMeta(item: LmsPortalCourseRespVO) {
  const categoryText = item.categoryNames?.join('、')
  return [categoryText, item.lecturerNames?.join('、')].filter(Boolean).join(' · ')
}

/** 初始化 */
onMounted(handleRefresh)

/** 从缓存页面返回时刷新列表 */
onActivated(() => {
  if (!activated) {
    activated = true
    return
  }
  handleRefresh()
})
</script>

<template>
  <ContentWrap>
    <div v-loading="loading" class="min-h-300px" data-testid="lms-my-favorite-list">
      <ElEmpty v-if="!loading && !list.length" description="暂无收藏的课程，可到选课报名页收藏" />
      <ElRow :gutter="16">
        <ElCol v-for="item in list" :key="item.id" :lg="6" :md="8" :xs="24">
          <ElCard :body-style="{ padding: '0' }" class="mb-16px" shadow="hover">
            <ElImage :src="item.coverUrl" class="block h-140px w-full" fit="cover">
              <template #error>
                <div
                  class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]"
                >
                  <Icon :size="36" color="var(--el-text-color-placeholder)" icon="ep:reading" />
                </div>
              </template>
            </ElImage>
            <div class="p-12px">
              <div class="flex items-center justify-between gap-8px">
                <span :title="item.name" class="truncate font-bold">{{ item.name }}</span>
                <ElButton
                  data-testid="lms-favorite-unstar-btn"
                  link
                  title="取消收藏"
                  type="warning"
                  @click="handleUnfavorite(item)"
                >
                  <Icon :size="18" icon="ep:star-filled" />
                </ElButton>
              </div>
              <p
                class="my-6px h-36px text-12px leading-18px line-clamp-2 text-[var(--el-text-color-secondary)]"
              >
                {{ item.introduction }}
              </p>
              <div
                class="flex items-center justify-between gap-8px text-12px text-[var(--el-text-color-secondary)]"
              >
                <span :title="getCourseMeta(item)" class="truncate">{{ getCourseMeta(item) }}</span>
                <span class="shrink-0">{{ item.lessonCount }} 课时 · {{ item.credit }} 学分</span>
              </div>
              <div class="mt-8px flex items-center justify-between">
                <ElTag
                  :type="item.enrollmentId ? 'success' : canJoin(item) ? 'info' : 'warning'"
                  data-testid="lms-favorite-status-tag"
                  size="small"
                >
                  {{ getStatusText(item) }}
                </ElTag>
                <ElButton
                  v-if="item.enrollmentId"
                  data-testid="lms-favorite-learn-btn"
                  size="small"
                  type="primary"
                  @click="push({ name: 'LmsPortalLearn', query: { id: item.enrollmentId } })"
                >
                  进入学习
                </ElButton>
                <ElButton
                  v-else-if="canJoin(item)"
                  :loading="joiningCourseId === item.id"
                  data-testid="lms-favorite-join-btn"
                  plain
                  size="small"
                  type="primary"
                  @click="handleJoin(item)"
                >
                  立即选课
                </ElButton>
              </div>
            </div>
          </ElCard>
        </ElCol>
      </ElRow>
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </ContentWrap>
</template>
