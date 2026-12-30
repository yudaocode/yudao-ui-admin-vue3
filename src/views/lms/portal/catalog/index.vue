<!-- 选课报名页 -->
<script lang="ts" setup>
import { parseId } from '@/utils'
import { PortalSearchDialog } from '@/views/lms/portal/components'

import CourseTab from './modules/course-tab.vue'
import CatalogDetail from './modules/detail.vue'
import LecturerDetail from './modules/lecturer-detail.vue'
import LecturerTab from './modules/lecturer-tab.vue'
import PlanTab from './modules/plan-tab.vue'

defineOptions({ name: 'LmsPortalCatalog' })

const route = useRoute()
const router = useRouter()

const activeTab = ref('course')
const keyword = ref('') // 全局检索关键词
const courseTabRef = ref<InstanceType<typeof CourseTab>>()
const planTabRef = ref<InstanceType<typeof PlanTab>>()
const detailRef = ref<InstanceType<typeof CatalogDetail>>()
const lecturerDetailRef = ref<InstanceType<typeof LecturerDetail>>()
const searchDialogRef = ref<InstanceType<typeof PortalSearchDialog>>()

/** 打开全局检索弹窗 */
function handleSearch() {
  searchDialogRef.value?.open(keyword.value)
}

/** 查看课程详情 */
function handleCourseDetail(id: number) {
  detailRef.value?.openCourse(id)
}

/** 查看计划详情 */
function handlePlanDetail(id: number) {
  detailRef.value?.openPlan(id)
}

/** 查看讲师主页 */
function handleLecturerDetail(id: number) {
  lecturerDetailRef.value?.open(id)
}

/** 选课后，刷新课程列表 */
function handleCourseChange() {
  courseTabRef.value?.handleRefresh()
}

/** 报名或退出后，刷新计划列表 */
function handlePlanChange() {
  planTabRef.value?.handleRefresh()
}

/** 按路由参数打开课程或计划详情，处理后清空参数，保证再次跳转同一编号时仍能打开 */
async function handleRouteQuery() {
  if (route.name !== 'LmsPortalCatalog') {
    return
  }
  const courseId = parseId(route.query.courseId)
  const planId = parseId(route.query.planId)
  if (!courseId && !planId) {
    return
  }
  if (courseId) {
    activeTab.value = 'course'
    handleCourseDetail(courseId)
  } else if (planId) {
    activeTab.value = 'plan'
    handlePlanDetail(planId)
  }
  await router.replace({ name: 'LmsPortalCatalog' })
}

/** 监听路由参数，缓存页面再次进入时打开对应详情 */
watch(() => route.query, handleRouteQuery)

/** 初始化 */
onMounted(handleRouteQuery)
</script>

<template>
  <ContentWrap>
    <!-- 全局检索 -->
    <div class="mb-12px flex gap-8px">
      <ElInput
        v-model="keyword"
        class="!w-420px"
        clearable
        data-testid="lms-portal-global-search"
        placeholder="搜索课程、课时正文、培训计划..."
        @keyup.enter="handleSearch"
      >
        <template #prefix>
          <Icon icon="ep:search" />
        </template>
      </ElInput>
      <ElButton type="primary" @click="handleSearch">
        <Icon class="mr-5px" icon="ep:search" />
        全局搜索
      </ElButton>
    </div>
    <ElTabs v-model="activeTab">
      <ElTabPane label="在线课程" name="course">
        <CourseTab ref="courseTabRef" @detail="handleCourseDetail" />
      </ElTabPane>
      <ElTabPane label="培训报名" name="plan">
        <PlanTab ref="planTabRef" @detail="handlePlanDetail" />
      </ElTabPane>
      <ElTabPane label="讲师名录" name="lecturer">
        <LecturerTab @detail="handleLecturerDetail" />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>

  <!-- 详情弹窗 -->
  <CatalogDetail
    ref="detailRef"
    @course-change="handleCourseChange"
    @lecturer-detail="handleLecturerDetail"
    @plan-change="handlePlanChange"
  />
  <!-- 讲师主页弹窗 -->
  <LecturerDetail ref="lecturerDetailRef" @course-detail="handleCourseDetail" />
  <!-- 全局检索弹窗 -->
  <PortalSearchDialog
    ref="searchDialogRef"
    @course-detail="handleCourseDetail"
    @plan-detail="handlePlanDetail"
  />
</template>
