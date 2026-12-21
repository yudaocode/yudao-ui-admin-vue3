<!-- 项目概况 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'
import type { PmsProjectOverviewRespVO, PmsProjectRespVO } from '@/api/pms/pm/project'
import type { PmsProjectAnnouncementRespVO } from '@/api/pms/pm/project/announcement'

import { getIterationPage } from '@/api/pms/pm/iteration'
import { getProjectOverview } from '@/api/pms/pm/project'
import { getProjectAnnouncementList } from '@/api/pms/pm/project/announcement'
import { useUserStore } from '@/store/modules/user'
import { formatDate, formatDateTime } from '@/utils/date'
import { getAllPageItems } from '@/utils'
import { DICT_TYPE, PmsIterationStatus, PmsProjectType } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatProjectCompletionRate, getIterationStatusTagType } from '@/views/pms/pm/utils'
import { WorkItemDetail } from '@/views/pms/pm/workitem/detail/components'

defineOptions({ name: 'PmsProjectOverview' })

const props = defineProps<{
  project: PmsProjectRespVO
  editable: boolean
}>()

const { push } = useRouter()

const loading = ref(false)
const announcements = ref<PmsProjectAnnouncementRespVO[]>([])
const iterations = ref<PmsIterationRespVO[]>([]) // 敏捷项目未完成迭代
const overview = ref<PmsProjectOverviewRespVO>({
  totalCount: 0,
  pendingCount: 0,
  processingCount: 0,
  completedCount: 0,
  typeCountMap: {},
  completedTrends: [],
  assignedWorkItems: []
})
const latestAnnouncement = computed(() => announcements.value[0])
const isAgileProject = computed(() => props.project.type === PmsProjectType.AGILE)
const trendChartOptions = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0, data: ['工作项数量'] },
  grid: { top: 44, right: 18, bottom: 14, left: 12, containLabel: true },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: overview.value.completedTrends.map((point) => point.date.slice(5)),
    axisTick: { show: false }
  },
  yAxis: { type: 'value', minInterval: 1, axisTick: { show: false } },
  series: [
    {
      name: '工作项数量',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      data: overview.value.completedTrends.map((point) => point.count),
      lineStyle: { width: 2, color: '#409eff' },
      itemStyle: { color: '#409eff' }
    }
  ]
})) // 近 14 日完成工作项折线图
const workItemDetailRef = ref<InstanceType<typeof WorkItemDetail>>()

/** 加载项目概况 */
async function loadOverview() {
  loading.value = true
  try {
    const iterationPromise = isAgileProject.value
      ? getAllPageItems<PmsIterationRespVO>((pageNo, pageSize) => {
          const params = { pageNo, pageSize, projectId: props.project.id }
          return getIterationPage(params)
        })
      : Promise.resolve([] as PmsIterationRespVO[])
    const [currentOverview, currentAnnouncements, currentIterations] = await Promise.all([
      getProjectOverview(props.project.id),
      getProjectAnnouncementList(props.project.id),
      iterationPromise
    ])
    overview.value = currentOverview
    announcements.value = currentAnnouncements
    iterations.value = currentIterations.filter(
      (iteration) => iteration.status !== PmsIterationStatus.COMPLETED
    )
  } finally {
    loading.value = false
  }
}

/** 打开项目公告设置 */
function handleAnnouncementConfig() {
  push({
    name: 'PmsProjectConfig',
    params: {
      id: props.project.id
    },
    query: {
      tabs: 'announcement'
    }
  })
}

/** 进入当前项目的全部事项并筛选当前用户负责的事项 */
function handleAssignedWorkItems() {
  push({
    name: 'PmsProjectDetail',
    params: { id: props.project.id },
    query: {
      tabs: isAgileProject.value ? 'all' : 'task',
      assigneeUserId: String(useUserStore().getUser.id)
    }
  })
}

/** 查看工作项详情 */
function handleDetail(id: number) {
  workItemDetailRef.value?.open(id)
}

/** 进入项目迭代列表 */
function handleIterationList() {
  push({
    name: 'PmsProjectDetail',
    params: { id: props.project.id },
    query: { tabs: 'iteration' }
  })
}

/** 查看迭代详情 */
function handleIterationDetail(iteration: PmsIterationRespVO) {
  if (!iteration.id) {
    return
  }
  push({ name: 'PmsIterationDetail', params: { id: iteration.id } })
}

/** 初始化 */
onMounted(loadOverview)
</script>

<template>
  <!-- 项目一览：统一布局和信息层级 -->
  <div v-loading="loading" class="grid grid-cols-2 gap-16px max-[1200px]:grid-cols-1">
    <!-- 项目公告 -->
    <ElCard class="min-h-300px" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-600">项目公告</span>
          <ElButton v-if="editable" link type="primary" @click="handleAnnouncementConfig">
            <Icon icon="ep:plus" />新建公告
          </ElButton>
        </div>
      </template>
      <ElEmpty v-if="!latestAnnouncement" :image-size="64" description="暂无公告" />
      <template v-else>
        <div class="min-h-178px rounded-4px bg-[var(--el-fill-color-light)] p-18px">
          <div class="flex items-center gap-12px">
            <ElAvatar :size="40">
              {{ latestAnnouncement.creatorUserName?.slice(0, 1) }}
            </ElAvatar>
            <div>
              <div class="font-600">{{ latestAnnouncement.creatorUserName }}</div>
              <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
                发布于 {{ formatDateTime(latestAnnouncement.createTime) }}
              </div>
            </div>
          </div>
          <div class="mt-18px line-clamp-4 whitespace-pre-wrap leading-24px">
            {{ latestAnnouncement.content }}
          </div>
        </div>
        <ElButton class="mt-12px" link type="primary" @click="handleAnnouncementConfig">
          查看全部公告
        </ElButton>
      </template>
    </ElCard>

    <!-- 敏捷项目迭代；通用项目展示工作项趋势 -->
    <ElCard v-if="isAgileProject" class="min-h-300px" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-8px">
            <span class="font-600">项目迭代</span>
            <span class="text-12px text-[var(--el-text-color-secondary)]">
              共 {{ iterations.length }} 个未完成迭代
            </span>
          </div>
          <ElButton link type="primary" @click="handleIterationList">查看更多</ElButton>
        </div>
      </template>
      <ElEmpty v-if="iterations.length === 0" :image-size="64" description="暂无未完成迭代" />
      <div v-else class="max-h-220px overflow-y-auto">
        <div
          v-for="iteration in iterations"
          :key="iteration.id"
          class="cursor-pointer rounded-4px border-0 border-b border-solid border-[var(--el-border-color-lighter)] p-10px last:border-b-0 hover:bg-[var(--el-fill-color-light)]"
          @click="handleIterationDetail(iteration)"
        >
          <div class="flex items-center justify-between gap-8px">
            <span class="truncate font-500">{{ iteration.name }}</span>
            <ElTag :type="getIterationStatusTagType(iteration.status)" size="small">
              {{ getDictLabel(DICT_TYPE.PMS_ITERATION_STATUS, iteration.status) }}
            </ElTag>
          </div>
          <div
            class="mt-6px flex items-center gap-10px text-12px text-[var(--el-text-color-secondary)]"
          >
            <span>
              {{ formatDate(iteration.startTime, 'YYYY-MM-DD') }} 至
              {{ formatDate(iteration.endTime, 'YYYY-MM-DD') }}
            </span>
            <span v-if="iteration.progress !== undefined">完成 {{ iteration.progress }}%</span>
          </div>
          <ElProgress
            class="mt-6px"
            :percentage="iteration.progress || 0"
            :stroke-width="6"
            :show-text="false"
          />
        </div>
      </div>
    </ElCard>
    <ElCard v-else class="min-h-300px" shadow="never">
      <template #header>
        <div class="flex items-center gap-8px">
          <span class="font-600">工作项趋势</span>
          <span class="text-12px text-[var(--el-text-color-secondary)]">近 14 日已完成</span>
        </div>
      </template>
      <Echart :height="220" :options="trendChartOptions" />
    </ElCard>

    <!-- 项目基本信息 -->
    <ElCard class="min-h-300px" shadow="never">
      <template #header>
        <span class="font-600">项目基本信息</span>
      </template>
      <ElDescriptions :column="2">
        <ElDescriptionsItem label="项目名称" :span="2">
          {{ project.name }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="项目周期" :span="2">
          {{ formatDate(project.startTime, 'YYYY-MM-DD') || '未设置' }} 至
          {{ formatDate(project.endTime, 'YYYY-MM-DD') || '未设置' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="项目管理员">
          {{ project.adminNames.join('、') || '未设置' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="项目成员"> {{ project.memberCount }} 人 </ElDescriptionsItem>
        <ElDescriptionsItem label="项目进度" :span="2">
          <ElProgress :percentage="formatProjectCompletionRate(project)" :stroke-width="8" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="项目描述" :span="2">
          {{ project.description || '暂无项目描述' }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ElCard>

    <!-- 分配给我的 -->
    <ElCard class="min-h-300px" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-600">分配给我的</span>
          <ElButton link type="primary" @click="handleAssignedWorkItems">查看更多</ElButton>
        </div>
      </template>
      <ElEmpty
        v-if="overview.assignedWorkItems.length === 0"
        description="暂无工作项"
        :image-size="64"
      />
      <div
        v-for="item in overview.assignedWorkItems.slice(0, 5)"
        :key="item.id"
        class="flex cursor-pointer items-center gap-8px border-0 border-b border-solid border-[var(--el-border-color-lighter)] py-10px last:border-b-0"
        @click="handleDetail(item.id)"
      >
        <div class="min-w-0 flex-1">
          <div class="truncate">{{ item.name }}</div>
          <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
            #{{ item.serialNumber }} · {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, item.type) }}
          </div>
        </div>
        <ElProgress :percentage="item.progress" :show-text="false" :stroke-width="6" />
      </div>
    </ElCard>
  </div>
  <!-- 工作项详情 -->
  <WorkItemDetail ref="workItemDetailRef" @success="loadOverview" />
</template>
