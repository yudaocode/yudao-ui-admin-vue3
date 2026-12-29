<!-- 选课报名页 -->
<script lang="ts" setup>
import CourseTab from './modules/course-tab.vue'
import CatalogDetail from './modules/detail.vue'
import LecturerDetail from './modules/lecturer-detail.vue'
import LecturerTab from './modules/lecturer-tab.vue'
import PlanTab from './modules/plan-tab.vue'

defineOptions({ name: 'LmsPortalCatalog' })

const activeTab = ref('course')
const courseTabRef = ref<InstanceType<typeof CourseTab>>()
const planTabRef = ref<InstanceType<typeof PlanTab>>()
const detailRef = ref<InstanceType<typeof CatalogDetail>>()
const lecturerDetailRef = ref<InstanceType<typeof LecturerDetail>>()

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
</script>

<template>
  <ContentWrap>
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
</template>
