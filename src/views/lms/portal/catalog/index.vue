<!-- 选课报名页 -->
<script lang="ts" setup>
// TODO DONE @AI：两个 tabs 需要分开噢；这样更好维护噢；已拆为 modules/course-tab.vue 与 modules/plan-tab.vue，本页只负责切换与详情弹窗
import CourseTab from './modules/course-tab.vue'
import CatalogDetail from './modules/detail.vue'
import PlanTab from './modules/plan-tab.vue'

defineOptions({ name: 'LmsPortalCatalog' })

const activeTab = ref('course')
const courseTabRef = ref<InstanceType<typeof CourseTab>>()
const planTabRef = ref<InstanceType<typeof PlanTab>>()
const detailRef = ref<InstanceType<typeof CatalogDetail>>()

/** 查看课程详情 */
function handleCourseDetail(id: number) {
  detailRef.value?.openCourse(id)
}

/** 查看计划详情 */
function handlePlanDetail(id: number) {
  detailRef.value?.openPlan(id)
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
    </ElTabs>
  </ContentWrap>

  <!-- 详情弹窗 -->
  <CatalogDetail
    ref="detailRef"
    @course-change="handleCourseChange"
    @plan-change="handlePlanChange"
  />
</template>
