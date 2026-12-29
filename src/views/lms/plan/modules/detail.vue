<!-- 培训计划详情抽屉 -->
<script lang="ts" setup>
import type { LmsPlanRespVO } from '@/api/lms/plan'

import { getPlan } from '@/api/lms/plan'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import PlanCourse from './plan-course.vue'
import PlanSchedule from './plan-schedule.vue'
import PlanUser from './plan-user.vue'

defineOptions({ name: 'LmsPlanDetail' })
const emit = defineEmits<{ change: [] }>()

const drawerVisible = ref(false)
const loading = ref(false)
const activeTab = ref('info')
const plan = ref<LmsPlanRespVO>()

/** 打开详情 */
async function open(id: number) {
  drawerVisible.value = true
  activeTab.value = 'info'
  plan.value = undefined
  await getDetail(id)
}

/** 加载计划 */
async function getDetail(id: number) {
  loading.value = true
  try {
    plan.value = await getPlan(id)
  } finally {
    loading.value = false
  }
}

/** 课程、学员或排课变更后，刷新计划与列表 */
async function handleChange() {
  await getDetail(plan.value!.id)
  emit('change')
}

/** 供父组件打开详情 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" :title="plan?.name || '培训计划'" destroy-on-close size="75%">
    <div v-loading="loading" class="min-h-200px" data-testid="lms-plan-detail-tabs">
      <ElTabs v-if="plan" v-model="activeTab">
        <ElTabPane label="基本信息" name="info">
          <ElDescriptions :column="2" border>
            <ElDescriptionsItem label="计划状态">
              <DictTag :type="LMS_DICT_TYPE.PLAN_STATUS" :value="plan.status" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="培训方式">
              <DictTag :type="LMS_DICT_TYPE.PLAN_TRAIN_MODE" :value="plan.trainMode" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="培训时间">
              {{ formatDateTime(plan.startTime) }} 至 {{ formatDateTime(plan.endTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="报名截止">
              {{ formatDateTime(plan.enrollEndTime, '-') }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="入班方式">
              <DictTag :type="LMS_DICT_TYPE.PLAN_JOIN_MODE" :value="plan.joinMode" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="人群范围">
              <DictTag :type="LMS_DICT_TYPE.PLAN_SCOPE_TYPE" :value="plan.scopeType" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="人数 / 名额">
              {{ plan.enrolledCount }} / {{ plan.maxCount || '不限' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="负责人">
              {{ plan.ownerUserNickname }}（{{ plan.deptName || '无部门' }}）
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="必修课按序">
              {{ plan.enforceCourseOrder ? '是' : '否' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="简介">
              {{ plan.description || '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="班务公告">
              <span class="whitespace-pre-wrap">{{ plan.notice || '-' }}</span>
            </ElDescriptionsItem>
          </ElDescriptions>
          <div v-if="plan.content" v-dompurify-html="plan.content" class="mt-16px"></div>
        </ElTabPane>
        <ElTabPane label="课程" lazy name="course">
          <PlanCourse :plan="plan" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="学员" lazy name="user">
          <PlanUser :plan="plan" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="排课" lazy name="schedule">
          <PlanSchedule :plan="plan" @change="handleChange" />
        </ElTabPane>
      </ElTabs>
    </div>
  </ElDrawer>
</template>
