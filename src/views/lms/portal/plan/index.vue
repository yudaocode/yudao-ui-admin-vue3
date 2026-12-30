<!-- 我的计划页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPortalPlanPageReqVO, LmsPortalPlanRespVO } from '@/api/lms/portal/plan'

import { getMyPlanPage } from '@/api/lms/portal/plan'
import {
  DICT_TYPE,
  LMS_ATTENDANCE_UNSIGNED_OPTION,
  LmsPlanScheduleStatusEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { isOpenableUrl } from '@/utils/url'

import DiscussionDialog from './modules/discussion-dialog.vue'
import NoticeDialog from './modules/notice-dialog.vue'
import SignInDialog from './modules/sign-in-dialog.vue'

defineOptions({ name: 'LmsPortalPlan' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsPortalPlanRespVO[]>([])
const queryParams = reactive<LmsPortalPlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const signInRef = ref<InstanceType<typeof SignInDialog>>()
const noticeRef = ref<InstanceType<typeof NoticeDialog>>()
const discussionRef = ref<InstanceType<typeof DiscussionDialog>>()
let activated = false // 是否已首次激活；首次进入由 onMounted 加载，避免重复请求

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMyPlanPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 初始化 */
onMounted(handleQuery)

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
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="参训状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择参训状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_USER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <div v-loading="loading" class="min-h-300px" data-testid="lms-my-plan-list">
    <ContentWrap v-if="!loading && !list.length">
      <ElEmpty description="暂无培训计划" />
    </ContentWrap>
    <ContentWrap v-for="plan in list" :key="plan.planId">
      <div class="mb-12px flex flex-wrap items-center gap-8px">
        <span class="text-16px font-bold">{{ plan.name }}</span>
        <DictTag :type="DICT_TYPE.LMS_PLAN_TRAIN_MODE" :value="plan.trainMode" />
        <DictTag :type="DICT_TYPE.LMS_PLAN_USER_STATUS" :value="plan.status" />
        <div class="ml-auto flex gap-8px">
          <ElButton
            data-testid="lms-portal-plan-notice-btn"
            size="small"
            @click="noticeRef?.open(plan.planId, plan.name)"
          >
            <Icon class="mr-4px" icon="ep:bell" />
            历史公告
          </ElButton>
          <ElButton
            data-testid="lms-portal-plan-discussion-btn"
            size="small"
            @click="discussionRef?.open(plan.planId, plan.name)"
          >
            <Icon class="mr-4px" icon="ep:chat-dot-round" />
            班级讨论
          </ElButton>
        </div>
      </div>
      <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
        培训时间：{{ formatDateTime(plan.startTime) }} 至 {{ formatDateTime(plan.endTime) }}
        <span v-if="plan.finishTime" class="ml-16px">
          结业时间：{{ formatDateTime(plan.finishTime) }}
        </span>
      </div>
      <ElProgress :percentage="plan.progress" class="mb-12px" />
      <ElAlert
        v-if="plan.notice"
        :closable="false"
        :title="`班务公告（${formatDateTime(plan.noticeTime)}）`"
        class="!mb-12px"
        type="info"
      >
        <span class="whitespace-pre-wrap">{{ plan.notice }}</span>
      </ElAlert>
      <ElTable v-if="plan.courses.length" :data="plan.courses">
        <ElTableColumn label="课程" min-width="200" prop="courseName" show-overflow-tooltip />
        <ElTableColumn align="center" label="类型" width="80">
          <template #default="{ row }">{{ row.required ? '必修' : '选修' }}</template>
        </ElTableColumn>
        <ElTableColumn label="进度" min-width="160">
          <template #default="{ row }"><ElProgress :percentage="row.progress ?? 0" /></template>
        </ElTableColumn>
        <ElTableColumn align="center" label="状态" width="90">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.LMS_ENROLLMENT_STATUS" :value="row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="操作" width="90">
          <template #default="{ row }">
            <ElButton
              v-if="row.enrollmentId"
              link
              type="primary"
              @click="push({ name: 'LmsPortalLearn', query: { id: row.enrollmentId } })"
            >
              去学习
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElTable v-if="plan.schedules.length" :data="plan.schedules" class="mt-12px">
        <ElTableColumn label="日程" min-width="160" prop="title" show-overflow-tooltip />
        <ElTableColumn align="center" label="类型" width="100">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE" :value="row.type" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="时间" width="170">
          <template #default="{ row }">
            <div>{{ formatDateTime(row.startTime) }}</div>
            <div>{{ formatDateTime(row.endTime) }}</div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="讲师" prop="lecturerName" width="100" />
        <ElTableColumn label="地点" min-width="120" prop="location" show-overflow-tooltip />
        <ElTableColumn align="center" label="考勤" width="100">
          <template #default="{ row }">
            <DictTag
              v-if="row.attendanceStatus != null"
              :type="DICT_TYPE.LMS_ATTENDANCE_STATUS"
              :value="row.attendanceStatus"
            />
            <span v-else>{{ LMS_ATTENDANCE_UNSIGNED_OPTION.label }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="操作" width="170">
          <template #default="{ row }">
            <span v-if="row.status === LmsPlanScheduleStatusEnum.CANCELLED">已取消</span>
            <template v-else>
              <ElButton v-if="row.signInOpen" link type="primary" @click="signInRef?.open(row)">
                签到
              </ElButton>
              <ElLink
                v-if="isOpenableUrl(row.joinUrl)"
                :href="row.joinUrl"
                rel="noopener noreferrer"
                target="_blank"
                type="primary"
                underline="never"
              >
                进入直播
              </ElLink>
              <ElLink
                v-if="isOpenableUrl(row.replayUrl)"
                :href="row.replayUrl"
                class="ml-8px"
                rel="noopener noreferrer"
                target="_blank"
                type="primary"
                underline="never"
              >
                看回放
              </ElLink>
            </template>
          </template>
        </ElTableColumn>
      </ElTable>
    </ContentWrap>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 表单弹窗：签到 -->
  <SignInDialog ref="signInRef" @success="handleRefresh" />
  <!-- 历史公告弹窗 -->
  <NoticeDialog ref="noticeRef" />
  <!-- 班级讨论弹窗 -->
  <DiscussionDialog ref="discussionRef" />
</template>
