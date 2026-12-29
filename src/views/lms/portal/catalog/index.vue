<!-- 选课报名页 -->
<script lang="ts" setup>
// TODO @AI：两个 tabs 需要分开噢；这样更好维护噢；
import type {
  LmsPortalCoursePageReqVO,
  LmsPortalCourseRespVO,
  LmsPortalPlanCatalogPageReqVO,
  LmsPortalPlanCatalogRespVO
} from '@/api/lms/portal/catalog'

import { getCatalogCoursePage, getCatalogPlanPage, toggleFavorite } from '@/api/lms/portal/catalog'
import { CommonStatusEnum, LMS_DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { CategorySelect } from '@/views/lms/category/components'

import CatalogDrawer from './modules/catalog-drawer.vue'

defineOptions({ name: 'LmsPortalCatalog' })

const message = useMessage()

const activeTab = ref('course')
const drawerRef = ref<InstanceType<typeof CatalogDrawer>>()

// ========== 课程 ==========

const courseLoading = ref(false)
const courseTotal = ref(0)
const courseList = ref<LmsPortalCourseRespVO[]>([])
const courseParams = reactive<LmsPortalCoursePageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined,
  categoryId: undefined
})

/** 刷新课程 */
async function getCourseList() {
  courseLoading.value = true
  try {
    const data = await getCatalogCoursePage(courseParams)
    courseList.value = data.list
    courseTotal.value = data.total
  } finally {
    courseLoading.value = false
  }
}

/** 搜索课程 */
async function handleCourseQuery() {
  courseParams.pageNo = 1
  await getCourseList()
}

/** 收藏或取消收藏 */
async function handleFavorite(course: LmsPortalCourseRespVO) {
  course.favorite = await toggleFavorite(course.id)
  message.success(course.favorite ? '收藏成功' : '已取消收藏')
}

// ========== 培训计划 ==========

const planLoading = ref(false)
const planTotal = ref(0)
const planList = ref<LmsPortalPlanCatalogRespVO[]>([])
const planParams = reactive<LmsPortalPlanCatalogPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  name: undefined
})

/** 刷新培训计划 */
async function getPlanList() {
  planLoading.value = true
  try {
    const data = await getCatalogPlanPage(planParams)
    planList.value = data.list
    planTotal.value = data.total
  } finally {
    planLoading.value = false
  }
}

/** 搜索培训计划 */
async function handlePlanQuery() {
  planParams.pageNo = 1
  await getPlanList()
}

/** 初始化 */
onMounted(() => Promise.all([getCourseList(), getPlanList()]))
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab">
      <!-- 课程 -->
      <ElTabPane label="在线课程" name="course">
        <div v-loading="courseLoading" class="min-h-300px" data-testid="lms-catalog-courses">
          <div class="mb-16px flex flex-wrap gap-8px">
            <!-- TODO @AI：应该回到 label 里；保持搜索的风格一致性；其它 portal 也是类似噢； -->
            <ElInput
              v-model="courseParams.name"
              class="!w-240px"
              clearable
              placeholder="请输入课程名称"
              @clear="handleCourseQuery"
              @keyup.enter="handleCourseQuery"
            />
            <CategorySelect
              v-model="courseParams.categoryId"
              :status="CommonStatusEnum.ENABLE"
              class="!w-240px"
              @change="handleCourseQuery"
            />
            <ElButton @click="handleCourseQuery">
              <Icon class="mr-5px" icon="ep:search" />
              搜索
            </ElButton>
          </div>
          <ElEmpty v-if="!courseLoading && !courseList.length" description="暂无开放选课的课程" />
          <ElRow :gutter="16">
            <ElCol v-for="item in courseList" :key="item.id" :lg="6" :md="8" :xs="24">
              <ElCard
                :body-style="{ padding: '0' }"
                class="mb-16px cursor-pointer"
                shadow="hover"
                @click="drawerRef?.openCourse(item.id)"
              >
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
                      :title="item.favorite ? '取消收藏' : '收藏'"
                      :type="item.favorite ? 'warning' : 'info'"
                      link
                      @click.stop="handleFavorite(item)"
                    >
                      <Icon :icon="item.favorite ? 'ep:star-filled' : 'ep:star'" :size="18" />
                    </ElButton>
                  </div>
                  <p
                    class="my-6px h-36px text-12px leading-18px line-clamp-2 text-[var(--el-text-color-secondary)]"
                  >
                    {{ item.introduction }}
                  </p>
                  <div
                    class="flex items-center justify-between text-12px text-[var(--el-text-color-secondary)]"
                  >
                    <span class="truncate">{{ item.lecturerNames?.join('、') }}</span>
                    <span class="shrink-0">
                      {{ item.lessonCount }} 课时 · {{ item.credit }} 学分
                    </span>
                  </div>
                  <ElTag v-if="item.enrollmentId" class="mt-8px" size="small" type="success">
                    已选课
                  </ElTag>
                </div>
              </ElCard>
            </ElCol>
          </ElRow>
          <Pagination
            v-model:limit="courseParams.pageSize"
            v-model:page="courseParams.pageNo"
            :total="courseTotal"
            @pagination="getCourseList"
          />
        </div>
      </ElTabPane>
      <!-- 培训计划 -->
      <ElTabPane label="培训报名" name="plan">
        <div v-loading="planLoading" class="min-h-300px" data-testid="lms-catalog-plans">
          <div class="mb-16px flex flex-wrap gap-8px">
            <ElInput
              v-model="planParams.name"
              class="!w-240px"
              clearable
              placeholder="请输入计划名称"
              @clear="handlePlanQuery"
              @keyup.enter="handlePlanQuery"
            />
            <ElButton @click="handlePlanQuery">
              <Icon class="mr-5px" icon="ep:search" />
              搜索
            </ElButton>
          </div>
          <ElEmpty v-if="!planLoading && !planList.length" description="暂无开放报名的培训计划" />
          <ElRow :gutter="16">
            <ElCol v-for="item in planList" :key="item.id" :md="12" :xs="24">
              <ElCard
                class="mb-16px cursor-pointer"
                shadow="hover"
                @click="drawerRef?.openPlan(item.id)"
              >
                <div class="mb-8px flex items-center gap-8px">
                  <span class="truncate font-bold">{{ item.name }}</span>
                  <DictTag :type="LMS_DICT_TYPE.PLAN_TRAIN_MODE" :value="item.trainMode" />
                  <DictTag
                    v-if="item.planUserStatus != null"
                    :type="LMS_DICT_TYPE.PLAN_USER_STATUS"
                    :value="item.planUserStatus"
                  />
                </div>
                <p class="mb-8px truncate text-13px text-[var(--el-text-color-secondary)]">
                  {{ item.description || '暂无简介' }}
                </p>
                <div class="text-13px leading-24px">
                  <div>
                    培训时间：{{ formatDate(item.startTime) }} 至 {{ formatDate(item.endTime) }}
                  </div>
                  <div>报名截止：{{ formatDateTime(item.enrollEndTime) }}</div>
                  <div>已报名：{{ item.enrolledCount }} / {{ item.maxCount || '不限' }}</div>
                </div>
              </ElCard>
            </ElCol>
          </ElRow>
          <Pagination
            v-model:limit="planParams.pageSize"
            v-model:page="planParams.pageNo"
            :total="planTotal"
            @pagination="getPlanList"
          />
        </div>
      </ElTabPane>
    </ElTabs>
  </ContentWrap>

  <!-- 详情抽屉 -->
  <CatalogDrawer ref="drawerRef" @course-change="getCourseList" @plan-change="getPlanList" />
</template>
