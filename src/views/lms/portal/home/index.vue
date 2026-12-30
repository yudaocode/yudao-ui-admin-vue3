<!-- 学习首页：一键续学、在学课程、近期排课与学习活跃 -->
<script lang="ts" setup>
import type { LmsPortalHomeCourseVO, LmsPortalHomeSummaryRespVO } from '@/api/lms/portal/home'

import { getPortalHomeSummary } from '@/api/lms/portal/home'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { isOpenableUrl } from '@/utils/url'
import { PortalSearchDialog } from '@/views/lms/portal/components'
import SignInDialog from '@/views/lms/portal/plan/modules/sign-in-dialog.vue'

import ActivityHeatmap from './modules/activity-heatmap.vue'

defineOptions({ name: 'LmsPortalHome' })

/** KPI 卡片 */
interface KpiItem {
  title: string // 标题
  value: number | string // 数值
  icon: string // 图标
  routeName?: string // 点击跳转的路由名，为空表示不可跳转
}

const { push } = useRouter()
const userStore = useUserStore()

const loading = ref(true)
const summary = ref<LmsPortalHomeSummaryRespVO>()
const signInRef = ref<InstanceType<typeof SignInDialog>>()
const searchDialogRef = ref<InstanceType<typeof PortalSearchDialog>>()
const keyword = ref('') // 快捷检索关键词
let activated = false // 是否已首次激活；首次进入由 onMounted 加载，避免重复请求

const resumeCourse = computed(() => summary.value?.resumeCourse) // 一键续学的课程
const canViewCourse = computed(() => checkPermi(['lms:portal-course:query'])) // 是否有“我的课程”菜单
const canViewCatalog = computed(() => checkPermi(['lms:portal-catalog:query'])) // 是否有“选课中心”菜单
const kpiList = computed<KpiItem[]>(() => {
  const data = summary.value
  if (!data) {
    return []
  }
  const canViewCredit = checkPermi(['lms:portal-credit:query'])
  const canViewCertificate = checkPermi(['lms:portal-certificate:query'])
  return [
    { title: '在学课程', value: data.learningCourseCount, icon: 'ep:reading' },
    { title: '已完课程', value: data.finishedCourseCount, icon: 'ep:circle-check' },
    { title: '累计有效学时', value: formatSeconds(data.totalEffectiveDuration), icon: 'ep:timer' },
    {
      title: '本年学分',
      value: data.yearCredit,
      icon: 'ep:medal',
      routeName: canViewCredit ? 'LmsPortalCredit' : undefined
    },
    {
      title: '有效证书',
      value: data.certificateCount,
      icon: 'ep:trophy',
      routeName: canViewCertificate ? 'LmsPortalCertificate' : undefined
    }
  ]
})

/** 加载首页汇总 */
async function getSummary() {
  loading.value = true
  try {
    summary.value = await getPortalHomeSummary()
  } finally {
    loading.value = false
  }
}

/** 课程来源文案 */
function getSourceText(course: LmsPortalHomeCourseVO) {
  return course.planId ? course.planName || '培训计划' : '自主选课'
}

/** 进入课程学习 */
function handleLearn(course: LmsPortalHomeCourseVO) {
  push({ name: 'LmsPortalLearn', query: { id: course.enrollmentId } })
}

/** 点击 KPI 卡片，跳转到对应页面 */
function handleKpiClick(item: KpiItem) {
  if (item.routeName) {
    push({ name: item.routeName })
  }
}

/** 打开学习中心检索弹窗 */
function handleSearch() {
  searchDialogRef.value?.open(keyword.value)
}

/** 检索结果查看课程详情：跳转选课中心并打开课程详情 */
function handleCourseDetail(courseId: number) {
  push({ name: 'LmsPortalCatalog', query: { courseId } })
}

/** 检索结果查看计划详情：跳转选课中心并打开计划详情 */
function handlePlanDetail(planId: number) {
  push({ name: 'LmsPortalCatalog', query: { planId } })
}

/** 初始化 */
onMounted(getSummary)

/** 从缓存页面返回时刷新汇总 */
onActivated(() => {
  if (!activated) {
    activated = true
    return
  }
  getSummary()
})
</script>

<template>
  <div v-loading="loading" class="min-h-400px" data-testid="lms-portal-home">
    <!-- 欢迎区与 KPI -->
    <ContentWrap>
      <div class="mb-16px flex flex-wrap items-center gap-12px">
        <span class="text-18px font-bold">欢迎回来，{{ userStore.getUser.nickname }}</span>
        <ElTag
          v-if="summary && summary.streakDays > 0"
          data-testid="lms-portal-home-streak"
          effect="dark"
          round
          type="warning"
        >
          <Icon class="mr-4px" icon="ep:sunny" />
          连续学习 {{ summary.streakDays }} 天
        </ElTag>
        <ElInput
          v-if="canViewCatalog"
          v-model="keyword"
          class="ml-auto !w-320px"
          clearable
          data-testid="lms-portal-home-search"
          placeholder="搜索课程、课时正文、培训计划..."
          @keyup.enter="handleSearch"
        >
          <template #append>
            <ElButton @click="handleSearch">
              <Icon icon="ep:search" />
            </ElButton>
          </template>
        </ElInput>
      </div>
      <div class="grid grid-cols-2 gap-16px md:grid-cols-5" data-testid="lms-portal-home-kpi">
        <div
          v-for="item in kpiList"
          :key="item.title"
          :class="{ 'cursor-pointer hover:bg-[var(--el-fill-color)]': item.routeName }"
          class="rounded-4px bg-[var(--el-fill-color-light)] p-16px"
          @click="handleKpiClick(item)"
        >
          <div class="flex items-center gap-6px text-13px text-[var(--el-text-color-secondary)]">
            <Icon :icon="item.icon" />
            {{ item.title }}
            <Icon v-if="item.routeName" class="ml-auto" icon="ep:arrow-right" />
          </div>
          <div class="mt-6px text-24px font-bold">{{ item.value }}</div>
        </div>
      </div>
    </ContentWrap>

    <!-- 继续学习 -->
    <ContentWrap data-testid="lms-portal-home-resume">
      <div v-if="resumeCourse" class="flex flex-wrap items-center gap-16px">
        <ElImage
          :src="resumeCourse.coverUrl"
          class="h-90px w-160px shrink-0 rounded-4px"
          fit="cover"
        >
          <template #error>
            <div class="h-full flex items-center justify-center bg-[var(--el-fill-color-light)]">
              <Icon :size="32" color="var(--el-text-color-placeholder)" icon="ep:reading" />
            </div>
          </template>
        </ElImage>
        <div class="min-w-0 flex-1">
          <div class="mb-6px flex items-center gap-8px">
            <span :title="resumeCourse.courseName" class="truncate text-16px font-bold">
              {{ resumeCourse.courseName }}
            </span>
            <ElTag class="shrink-0" size="small" type="info">
              {{ getSourceText(resumeCourse) }}
            </ElTag>
          </div>
          <div
            v-if="resumeCourse.lastLessonName"
            class="mb-6px truncate text-13px text-[var(--el-text-color-secondary)]"
          >
            上次学到：{{ resumeCourse.lastLessonName }}
          </div>
          <ElProgress :percentage="resumeCourse.progress" />
        </div>
        <ElButton size="large" type="primary" @click="handleLearn(resumeCourse)">
          <Icon class="mr-5px" icon="ep:video-play" />
          继续学习
        </ElButton>
      </div>
      <ElEmpty v-else-if="summary" :image-size="80" description="当前没有未完成的课程">
        <ElButton v-if="canViewCatalog" type="primary" @click="push({ name: 'LmsPortalCatalog' })">
          去选课中心挑一门课
        </ElButton>
      </ElEmpty>
    </ContentWrap>

    <ElRow :gutter="16">
      <ElCol :md="15" :xs="24">
        <!-- 进行中的课程 -->
        <ContentWrap data-testid="lms-portal-home-courses" title="进行中的课程">
          <template v-if="canViewCourse" #header>
            <ElButton
              class="ml-auto"
              link
              type="primary"
              @click="push({ name: 'LmsPortalCourse' })"
            >
              查看全部
              <Icon class="ml-4px" icon="ep:arrow-right" />
            </ElButton>
          </template>
          <ElEmpty
            v-if="!summary?.learningCourses.length"
            :image-size="60"
            description="暂无进行中的课程"
          />
          <div
            v-for="item in summary?.learningCourses"
            :key="item.enrollmentId"
            class="flex items-center gap-16px border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-12px last:border-b-0"
          >
            <div class="min-w-0 flex-1">
              <div class="mb-4px flex items-center gap-8px">
                <span :title="item.courseName" class="truncate font-bold">
                  {{ item.courseName }}
                </span>
                <span class="shrink-0 text-12px text-[var(--el-text-color-secondary)]">
                  {{ getSourceText(item) }}
                </span>
              </div>
              <ElProgress :percentage="item.progress" />
              <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
                已完成 {{ item.finishedLessonCount }} / {{ item.lessonCount ?? 0 }} 课时
              </div>
            </div>
            <ElButton class="shrink-0" size="small" type="primary" @click="handleLearn(item)">
              继续学习
            </ElButton>
          </div>
        </ContentWrap>
        <!-- 学习活跃热力图 -->
        <ContentWrap data-testid="lms-portal-home-heatmap" title="近 90 天学习活跃热力图">
          <ActivityHeatmap :data="summary?.activityHeatmap ?? []" />
        </ContentWrap>
      </ElCol>
      <ElCol :md="9" :xs="24">
        <!-- 近期排课提醒 -->
        <ContentWrap data-testid="lms-portal-home-schedules" title="近期排课提醒（14 天内）">
          <ElEmpty
            v-if="!summary?.upcomingSchedules.length"
            :image-size="60"
            description="近 14 天没有排课"
          />
          <div
            v-for="item in summary?.upcomingSchedules"
            :key="item.scheduleId"
            class="mb-12px rounded-4px bg-[var(--el-fill-color-light)] p-12px last:mb-0"
          >
            <div class="mb-6px flex items-center gap-8px">
              <span :title="item.title" class="min-w-0 flex-1 truncate font-bold">
                {{ item.title }}
              </span>
              <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE" :value="item.type" />
            </div>
            <div class="text-12px text-[var(--el-text-color-secondary)] leading-20px">
              <div v-if="item.planName" class="truncate">所属计划：{{ item.planName }}</div>
              <div>
                {{ formatDateTime(item.startTime) }} 至 {{ formatDateTime(item.endTime) }}
              </div>
              <div v-if="item.location" class="truncate">地点：{{ item.location }}</div>
            </div>
            <div class="mt-8px flex flex-wrap items-center gap-8px">
              <DictTag
                v-if="item.attendanceStatus != null"
                :type="DICT_TYPE.LMS_ATTENDANCE_STATUS"
                :value="item.attendanceStatus"
              />
              <ElLink
                v-if="isOpenableUrl(item.liveUrl)"
                :href="item.liveUrl"
                rel="noopener noreferrer"
                target="_blank"
                type="primary"
                underline="never"
              >
                进入直播
              </ElLink>
              <ElButton
                v-if="item.signInOpen"
                class="ml-auto"
                size="small"
                type="primary"
                @click="signInRef?.open({ id: item.scheduleId, title: item.title })"
              >
                去签到
              </ElButton>
            </div>
          </div>
        </ContentWrap>
      </ElCol>
    </ElRow>
  </div>

  <!-- 表单弹窗：签到 -->
  <SignInDialog ref="signInRef" @success="getSummary" />
  <!-- 学习中心检索弹窗 -->
  <PortalSearchDialog
    v-if="canViewCatalog"
    ref="searchDialogRef"
    @course-detail="handleCourseDetail"
    @plan-detail="handlePlanDetail"
  />
</template>
