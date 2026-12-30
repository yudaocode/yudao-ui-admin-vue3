<!-- 完课转化漏斗面板：转化漏斗、逐课时（计划内逐课程）流失分布与静默/风险学员名单 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type {
  LmsEnrollmentFunnelReqVO,
  LmsEnrollmentFunnelRespVO,
  LmsEnrollmentRespVO,
  LmsEnrollmentRiskPageReqVO,
  LmsEnrollmentRiskRespVO
} from '@/api/lms/study/enrollment'

import { getEnrollmentFunnel, getEnrollmentRiskPage } from '@/api/lms/study/enrollment'
import { Echart } from '@/components/echart'
import {
  LMS_ENROLLMENT_RISK_ALL_OPTION,
  LmsEnrollmentRiskTypeEnum,
  LmsEnrollmentRiskTypeOptions,
  LmsEnrollmentSilentDaysOptions
} from '@/utils/constants'
import { dateTimeColumnFormatter, formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'
import { PlanSelect } from '@/views/lms/plan/components'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'LmsEnrollmentFunnelPanel' })

/** KPI 卡片 */
interface KpiItem {
  title: string // 标题
  value: number | string // 数值
  tip: string // 副标题
  riskType?: number // 点击时切换风险名单的风险类型，为空表示不可点击
}

/** 风险名单的分页与筛选 */
interface RiskQueryParams extends PageParam {
  nickname?: string // 学员昵称，模糊匹配
  riskType: number // 风险类型，0 表示全部风险
}

const props = withDefaults(
  defineProps<{
    fixedPlanId?: number // 固定培训计划编号，传入时隐藏计划筛选框（供培训计划详情弹窗复用）
    initialCourseId?: number // 初始课程编号（供课程列表直达时回填）
    initialPlanId?: number // 初始培训计划编号
    showActions?: boolean // 是否展示延期等行操作按钮
  }>(),
  {
    fixedPlanId: undefined,
    initialCourseId: undefined,
    initialPlanId: undefined,
    showActions: true
  }
)
const emit = defineEmits<{
  'user-summary': [userId: number] // 查看学员学习总览
  'lesson-detail': [row: LmsEnrollmentRespVO] // 查看课时学习明细
  deadline: [row: LmsEnrollmentRespVO] // 修改学习截止时间
}>()

const DEFAULT_SILENT_DAYS = 7 // 默认静默未学阈值，单位：天
const CHART_ZOOM_SIZE = 10 // 柱状图超过该数量时开启横向滚动

const loading = ref(true)
const funnel = ref<LmsEnrollmentFunnelRespVO>()
const appliedScope = ref<LmsEnrollmentFunnelReqVO>({
  courseId: undefined,
  planId: undefined,
  deptId: undefined,
  silentDays: DEFAULT_SILENT_DAYS
}) // 当前图表对应的筛选条件，避免未搜索的筛选改动影响图表模式
const scopeParams = reactive<LmsEnrollmentFunnelReqVO>({
  courseId: props.initialCourseId,
  planId: props.fixedPlanId ?? props.initialPlanId,
  deptId: undefined,
  silentDays: DEFAULT_SILENT_DAYS
})
const riskLoading = ref(true)
const riskTotal = ref(0)
const riskList = ref<LmsEnrollmentRiskRespVO[]>([])
const riskParams = reactive<RiskQueryParams>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  riskType: LMS_ENROLLMENT_RISK_ALL_OPTION.value
})
const courseChartRef = ref<InstanceType<typeof Echart>>()

const canUpdate = computed(() => props.showActions && checkPermi(['lms:study-archive:update'])) // 是否展示延期按钮
const dropoffMode = computed(() => {
  if (appliedScope.value.courseId) {
    return 'lesson'
  }
  return appliedScope.value.planId ? 'course' : 'none'
}) // 右侧图表模式：lesson 逐课时流失，course 计划内逐课程，none 全局视角不展示
const kpiList = computed<KpiItem[]>(() => {
  const data = funnel.value
  if (!data) {
    return []
  }
  return [
    {
      title: '有效选课数',
      value: data.enrolledCount,
      tip: `已开课 ${data.startedCount} 人`
    },
    {
      title: '完课转化率',
      value: `${data.finishRate}%`,
      tip: `已完课 ${data.finishedCount} / 进度过半 ${data.halfFinishedCount}`
    },
    {
      title: '静默未学人数',
      value: data.silentCount,
      tip: `超 ${data.silentDays} 天未学习`,
      riskType: LmsEnrollmentRiskTypeEnum.SILENT
    },
    {
      title: '逾期 / 临期人数',
      value: data.overdueCount + data.expiringCount,
      tip: `已逾期 ${data.overdueCount} · 3日内临期 ${data.expiringCount}`,
      riskType: LmsEnrollmentRiskTypeEnum.OVERDUE
    }
  ]
})
const funnelStages = computed(() => {
  const data = funnel.value
  if (!data) {
    return []
  }
  return [
    {
      name: '有效选课',
      value: data.enrolledCount,
      rate: 100
    },
    {
      name: '已开课',
      value: data.startedCount,
      rate: data.startRate
    },
    {
      name: '进度过半',
      value: data.halfFinishedCount,
      rate: data.halfFinishRate
    },
    {
      name: '已完课',
      value: data.finishedCount,
      rate: data.finishRate
    }
  ]
}) // 漏斗四阶段，转化率均相对有效选课
const funnelOptions = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'item', formatter: '{b}：{c} 人' },
  series: [
    {
      type: 'funnel',
      top: 10,
      bottom: 10,
      left: '10%',
      width: '80%',
      min: 0,
      max: Math.max(funnel.value?.enrolledCount ?? 0, 1),
      minSize: '20%',
      sort: 'none',
      gap: 2,
      label: { show: true, position: 'inside', formatter: '{b}\n{c} 人' },
      data: funnelStages.value.map((item) => ({ name: item.name, value: item.value }))
    }
  ]
}))
const lessonOptions = computed<EChartsOption>(() => {
  const list = funnel.value?.lessonDropoffs ?? []
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, data: ['完成人数', '较上节流失', '完课率'] },
    grid: { left: 40, right: 50, top: 40, bottom: list.length > CHART_ZOOM_SIZE ? 60 : 30 },
    dataZoom: buildDataZoom(list.length),
    xAxis: {
      type: 'category',
      data: list.map((item) => item.lessonName),
      axisLabel: { interval: 0, width: 80, overflow: 'truncate' }
    },
    yAxis: [
      { type: 'value', name: '人数', minInterval: 1 },
      { type: 'value', name: '完课率', min: 0, max: 100, axisLabel: { formatter: '{value}%' } }
    ],
    series: [
      { name: '完成人数', type: 'bar', data: list.map((item) => item.finishedCount) },
      { name: '较上节流失', type: 'bar', data: list.map((item) => item.dropoffCount) },
      {
        name: '完课率',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: list.map((item) => item.finishRate)
      }
    ]
  }
})
const courseOptions = computed<EChartsOption>(() => {
  const list = funnel.value?.courseDropoffs ?? []
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, data: ['已开课', '已完课'] },
    grid: { left: 40, right: 20, top: 40, bottom: list.length > CHART_ZOOM_SIZE ? 60 : 30 },
    dataZoom: buildDataZoom(list.length),
    xAxis: {
      type: 'category',
      data: list.map((item) => item.courseName ?? String(item.courseId)),
      axisLabel: { interval: 0, width: 90, overflow: 'truncate' }
    },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      { name: '已开课', type: 'bar', data: list.map((item) => item.startedCount) },
      { name: '已完课', type: 'bar', data: list.map((item) => item.finishedCount) }
    ]
  }
})

/** 数量较多时开启横向滚动，默认展示前若干项 */
function buildDataZoom(count: number): EChartsOption['dataZoom'] {
  if (count <= CHART_ZOOM_SIZE) {
    return []
  }
  const end = Math.round((CHART_ZOOM_SIZE / count) * 100)
  return [
    {
      type: 'slider',
      start: 0,
      end,
      bottom: 8,
      height: 16
    },
    {
      type: 'inside',
      start: 0,
      end
    }
  ]
}

/** 加载完课漏斗 */
async function loadFunnel() {
  loading.value = true
  try {
    const params = { ...scopeParams }
    funnel.value = await getEnrollmentFunnel(params)
    appliedScope.value = params
  } finally {
    loading.value = false
  }
}

/** 加载风险名单 */
async function loadRiskPage() {
  riskLoading.value = true
  try {
    const params: LmsEnrollmentRiskPageReqVO = {
      ...scopeParams,
      pageNo: riskParams.pageNo,
      pageSize: riskParams.pageSize,
      nickname: riskParams.nickname,
      riskType: riskParams.riskType || undefined
    }
    const data = await getEnrollmentRiskPage(params)
    riskList.value = data.list
    riskTotal.value = data.total
  } finally {
    riskLoading.value = false
  }
}

/** 刷新漏斗与风险名单 */
async function handleRefresh() {
  await Promise.all([loadFunnel(), loadRiskPage()])
}

/** 搜索 */
async function handleQuery() {
  riskParams.pageNo = 1
  await handleRefresh()
}

/** 重置筛选条件；固定计划时保留计划 */
async function handleReset() {
  scopeParams.courseId = undefined
  scopeParams.planId = props.fixedPlanId
  scopeParams.deptId = undefined
  scopeParams.silentDays = DEFAULT_SILENT_DAYS
  riskParams.nickname = undefined
  riskParams.riskType = LMS_ENROLLMENT_RISK_ALL_OPTION.value
  await handleQuery()
}

/** 切换课程、计划筛选并重新查询；固定计划时忽略传入的计划 */
async function setScope(courseId?: number, planId?: number) {
  scopeParams.courseId = courseId
  scopeParams.planId = props.fixedPlanId ?? planId
  await handleQuery()
}

/** 风险名单搜索 */
async function handleRiskQuery() {
  riskParams.pageNo = 1
  await loadRiskPage()
}

/** 点击 KPI 卡片，将风险名单切换到对应风险类型 */
async function handleKpiClick(item: KpiItem) {
  if (!item.riskType) {
    return
  }
  riskParams.riskType = item.riskType
  await handleRiskQuery()
}

/** 下钻到计划内的某门课程，查看逐课时流失分布 */
async function handleDrillCourse(courseId: number) {
  scopeParams.courseId = courseId
  await handleQuery()
}

/** 点击计划内逐课程柱状图，下钻到对应课程 */
function handleCourseChartClick(params: { dataIndex: number }) {
  const course = funnel.value?.courseDropoffs[params.dataIndex]
  if (course) {
    handleDrillCourse(course.courseId)
  }
}

/** 风险标签的文案与颜色 */
function getRiskOption(riskType: number) {
  return LmsEnrollmentRiskTypeOptions.find((item) => item.value === riskType)
}

/** 计划内逐课程图表实例就绪或更换时，绑定点击下钻 */
watch(
  () => courseChartRef.value?.chart,
  (chart) => {
    chart?.on('click', handleCourseChartClick)
  }
)

/** 初始化 */
onMounted(handleQuery)

/** 供父组件刷新数据、切换课程或计划筛选 */
defineExpose({ handleRefresh, setScope })
</script>

<template>
  <div data-testid="lms-funnel-panel">
    <!-- 筛选 -->
    <ElForm :inline="true" :model="scopeParams" label-width="68px">
      <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseId">
        <CourseSelect v-model="scopeParams.courseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem
        v-if="!fixedPlanId && checkPermi(['lms:plan:query'])"
        label="培训计划"
        prop="planId"
      >
        <PlanSelect v-model="scopeParams.planId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptId">
        <DeptSelect v-model="scopeParams.deptId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="静默阈值" prop="silentDays">
        <ElSelect v-model="scopeParams.silentDays" class="!w-140px">
          <ElOption
            v-for="item in LmsEnrollmentSilentDaysOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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

    <div v-loading="loading">
      <!-- KPI -->
      <div class="mb-16px grid grid-cols-2 gap-16px md:grid-cols-4" data-testid="lms-funnel-kpi">
        <div
          v-for="item in kpiList"
          :key="item.title"
          :class="{ 'cursor-pointer hover:bg-[var(--el-fill-color)]': item.riskType }"
          class="rounded-4px bg-[var(--el-fill-color-light)] p-16px"
          @click="handleKpiClick(item)"
        >
          <div class="flex items-center text-13px text-[var(--el-text-color-secondary)]">
            {{ item.title }}
            <Icon v-if="item.riskType" class="ml-auto" icon="ep:filter" />
          </div>
          <div class="my-6px text-24px font-bold">{{ item.value }}</div>
          <div class="text-12px text-[var(--el-text-color-secondary)]">{{ item.tip }}</div>
        </div>
      </div>
      <!-- 图表 -->
      <ElRow :gutter="16">
        <ElCol :md="10" :xs="24">
          <div
            class="mb-16px border border-[var(--el-border-color-lighter)] rounded-4px border-solid p-12px"
            data-testid="lms-funnel-chart"
          >
            <div class="mb-8px font-bold">完课转化漏斗</div>
            <Echart :height="260" :options="funnelOptions" />
            <div class="flex flex-wrap items-center justify-center gap-x-8px gap-y-4px text-12px">
              <template v-for="(item, index) in funnelStages" :key="item.name">
                <Icon
                  v-if="index > 0"
                  class="text-[var(--el-text-color-placeholder)]"
                  icon="ep:arrow-right"
                />
                <span>
                  {{ item.name }}
                  <span class="font-bold">{{ item.value }}</span>
                  <span v-if="index > 0" class="text-[var(--el-text-color-secondary)]">
                    （{{ item.rate }}%）
                  </span>
                </span>
              </template>
            </div>
          </div>
        </ElCol>
        <ElCol :md="14" :xs="24">
          <div
            class="mb-16px border border-[var(--el-border-color-lighter)] rounded-4px border-solid p-12px"
            data-testid="lms-dropoff-chart"
          >
            <template v-if="dropoffMode === 'lesson'">
              <div class="mb-8px font-bold">逐课时完课与流失分布</div>
              <Echart
                v-if="funnel?.lessonDropoffs.length"
                :height="300"
                :options="lessonOptions"
              />
              <ElEmpty v-else :image-size="80" description="该课程暂无已发布课时" />
            </template>
            <template v-else-if="dropoffMode === 'course'">
              <div class="mb-8px font-bold">
                计划内逐课程完课分布
                <span class="ml-8px text-12px font-normal text-[var(--el-text-color-secondary)]">
                  点击柱子或下方课程可查看逐课时流失
                </span>
              </div>
              <template v-if="funnel?.courseDropoffs.length">
                <Echart ref="courseChartRef" :height="260" :options="courseOptions" />
                <div class="flex flex-wrap gap-8px">
                  <ElTag
                    v-for="item in funnel.courseDropoffs"
                    :key="item.courseId"
                    :type="item.required ? 'primary' : 'info'"
                    class="cursor-pointer"
                    @click="handleDrillCourse(item.courseId)"
                  >
                    {{ item.courseName }} · 完课率 {{ item.finishRate }}%
                  </ElTag>
                </div>
              </template>
              <ElEmpty v-else :image-size="80" description="该培训计划暂无课程" />
            </template>
            <ElEmpty
              v-else
              :image-size="80"
              description="请选择课程查看逐课时流失分布，或选择培训计划查看各课程完课分布"
            />
          </div>
        </ElCol>
      </ElRow>
    </div>

    <!-- 静默与风险学员名单 -->
    <div data-testid="lms-risk-table">
      <div class="mb-12px flex flex-wrap items-center justify-between gap-12px">
        <span class="text-15px font-bold">静默与风险学员名单（共 {{ riskTotal }} 人）</span>
        <div class="flex flex-wrap items-center gap-12px">
          <ElRadioGroup v-model="riskParams.riskType" size="small" @change="handleRiskQuery">
            <ElRadioButton :value="LMS_ENROLLMENT_RISK_ALL_OPTION.value">
              {{ LMS_ENROLLMENT_RISK_ALL_OPTION.label }}
            </ElRadioButton>
            <ElRadioButton
              v-for="item in LmsEnrollmentRiskTypeOptions"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </ElRadioButton>
          </ElRadioGroup>
          <ElInput
            v-model="riskParams.nickname"
            class="!w-200px"
            clearable
            placeholder="请输入学员姓名"
            size="small"
            @clear="handleRiskQuery"
            @keyup.enter="handleRiskQuery"
          />
        </div>
      </div>
      <ElTable v-loading="riskLoading" :data="riskList">
        <ElTableColumn label="学员" min-width="100">
          <template #default="{ row }">
            <ElLink
              v-if="showActions"
              type="primary"
              underline="never"
              @click="emit('user-summary', row.userId)"
            >
              {{ row.nickname }}
            </ElLink>
            <span v-else>{{ row.nickname }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
        <ElTableColumn label="课程" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <ElLink
              v-if="showActions"
              type="primary"
              underline="never"
              @click="emit('lesson-detail', row)"
            >
              {{ row.courseName }}
            </ElLink>
            <span v-else>{{ row.courseName }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="来源" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.planId ? row.planName || '培训计划' : '自主选课' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="风险" min-width="150">
          <template #default="{ row }">
            <ElTag
              v-for="riskType in row.riskTypes"
              :key="riskType"
              :type="getRiskOption(riskType)?.tagType"
              class="mr-4px"
              size="small"
            >
              {{ getRiskOption(riskType)?.label }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="已静默" width="80">
          <template #default="{ row }">{{ row.inactiveDays }} 天</template>
        </ElTableColumn>
        <ElTableColumn label="学习进度" min-width="150">
          <template #default="{ row }">
            <ElProgress :percentage="row.progress" />
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              {{ row.finishedLessonCount }} / {{ row.lessonCount ?? 0 }} 课时
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="最近学习" width="170">
          <template #default="{ row }">
            {{ row.lastStudyTime ? formatDateTime(row.lastStudyTime) : '从未学习' }}
          </template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="截止时间"
          prop="deadline"
          width="170"
        />
        <ElTableColumn v-if="canUpdate" align="center" fixed="right" label="操作" width="80">
          <template #default="{ row }">
            <ElButton link type="primary" @click="emit('deadline', row)">延期</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="riskParams.pageSize"
        v-model:page="riskParams.pageNo"
        :total="riskTotal"
        @pagination="loadRiskPage"
      />
    </div>
  </div>
</template>
