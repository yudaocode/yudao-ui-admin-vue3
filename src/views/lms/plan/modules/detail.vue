<!-- 培训计划详情弹窗 -->
<script lang="ts" setup>
import type { LmsPlanRespVO } from '@/api/lms/plan'

import { getPlan } from '@/api/lms/plan'
import { DICT_TYPE, LmsPlanJoinModeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { EnrollmentFunnelPanel } from '@/views/lms/study/components'

import PlanCourse from './course.vue'
import PlanDiscussion from './discussion.vue'
import PlanNotice from './notice.vue'
import PlanSchedule from './schedule.vue'
import PlanUser from './user.vue'

defineOptions({ name: 'LmsPlanDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('info')
const detailData = ref<LmsPlanRespVO>()

/** 打开详情 */
async function open(id: number) {
  dialogVisible.value = true
  activeTab.value = 'info'
  detailData.value = undefined
  await getDetail(id)
}

/** 加载计划 */
async function getDetail(id: number) {
  loading.value = true
  try {
    const data = await getPlan(id)
    if (!data) {
      message.error('培训计划不存在或已删除')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 课程、学员、排课或公告变更后，刷新计划与列表 */
async function handleChange() {
  emit('change')
  await getDetail(detailData.value!.id)
}

/** 供父组件打开培训计划详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="detailData?.name || '培训计划'"
    max-height="72vh"
    scroll
    width="80%"
  >
    <div v-loading="loading" class="min-h-200px" data-testid="lms-plan-detail-tabs">
      <ElTabs v-if="detailData" v-model="activeTab">
        <ElTabPane label="基本信息" name="info">
          <ElDescriptions :column="2" border>
            <ElDescriptionsItem label="计划状态">
              <DictTag :type="DICT_TYPE.LMS_PLAN_STATUS" :value="detailData.status" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="培训方式">
              <DictTag :type="DICT_TYPE.LMS_PLAN_TRAIN_MODE" :value="detailData.trainMode" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="培训时间">
              {{ formatDateTime(detailData.startTime) }} 至 {{ formatDateTime(detailData.endTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="报名截止">
              {{ formatDateTime(detailData.enrollEndTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="入班方式">
              <DictTag :type="DICT_TYPE.LMS_PLAN_JOIN_MODE" :value="detailData.joinMode" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="人群范围">
              <DictTag :type="DICT_TYPE.LMS_PLAN_SCOPE_TYPE" :value="detailData.scopeType" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="人数 / 名额">
              {{ detailData.enrolledCount }} / {{ detailData.maxCount || '不限' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="负责人">
              {{ detailData.ownerUserNickname }}
              <template v-if="detailData.deptName">（{{ detailData.deptName }}）</template>
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="协作者/助教">
              {{ detailData.assistantUserNicknames?.join('、') }}
            </ElDescriptionsItem>
            <ElDescriptionsItem
              :span="detailData.joinMode === LmsPlanJoinModeEnum.ASSIGN ? 2 : 1"
              label="必修课按序"
            >
              {{ detailData.enforceCourseOrder ? '是' : '否' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem
              v-if="detailData.joinMode !== LmsPlanJoinModeEnum.ASSIGN"
              label="开班后补报名"
            >
              {{ detailData.allowLateEnroll ? '允许' : '禁止' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="简介">
              {{ detailData.description }}
            </ElDescriptionsItem>
            <ElDescriptionsItem :span="2" label="班务公告">
              <span class="whitespace-pre-wrap">{{ detailData.notice }}</span>
            </ElDescriptionsItem>
          </ElDescriptions>
          <div
            v-if="detailData.content"
            v-dompurify-html="detailData.content"
            class="mt-16px"
          ></div>
        </ElTabPane>
        <ElTabPane label="课程" lazy name="course">
          <PlanCourse :plan="detailData" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="学员" lazy name="user">
          <PlanUser :plan="detailData" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="排课" lazy name="schedule">
          <PlanSchedule :plan="detailData" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="公告" lazy name="notice">
          <PlanNotice :plan="detailData" @change="handleChange" />
        </ElTabPane>
        <ElTabPane label="讨论区" lazy name="discussion">
          <PlanDiscussion :plan="detailData" />
        </ElTabPane>
        <ElTabPane
          v-if="checkPermi(['lms:study-archive:query'])"
          label="完课漏斗"
          lazy
          name="funnel"
        >
          <EnrollmentFunnelPanel :fixed-plan-id="detailData.id" :show-actions="false" />
        </ElTabPane>
      </ElTabs>
    </div>
  </Dialog>
</template>
