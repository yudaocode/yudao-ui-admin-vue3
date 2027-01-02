<!-- 名额与预约：选项、矩阵格、预约时段与交叉配额的名额管理 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type {
  SurveyOptionQuotaReconcileRespVO,
  SurveyOptionQuotaRespVO
} from '@/api/survey/survey/option-quota'
import type { SurveySlot } from '@/views/survey/components/schema'

import {
  deleteSurveyOptionQuotaList,
  getSurveyOptionQuotaList,
  reconcileSurveyOptionQuota
} from '@/api/survey/survey/option-quota'
import {
  SurveyStatusEnum,
  SurveyQuestionTypeEnum,
  SurveyQuotaFullStrategyEnum,
  SurveyOptionQuotaTypeEnum
} from '@/utils/constants'
import {
  getQuotaFullText,
  splitCrossKey,
  SURVEY_DEFAULT_QUOTA_FULL_TEXT
} from '@/views/survey/components/schema'
import { getQuotaLabel } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveyQuotaBookingForm from './quota-booking-form.vue'
import SurveyQuotaCrossForm from './quota-cross-form.vue'
import SurveyQuotaFullTextForm from './quota-full-text-form.vue'
import SurveyQuotaLimitForm from './quota-limit-form.vue'
import SurveyQuotaOptionForm from './quota-option-form.vue'

defineOptions({ name: 'SurveySettingQuota' })
const props = defineProps<{
  questionKey?: string // 需要定位的题目
}>()

const MAX_BATCH = 500 // 单次批量修改上限
const SLOT_TYPES: Record<number, string> = {
  [SurveyOptionQuotaTypeEnum.OPTION]: '选项',
  [SurveyOptionQuotaTypeEnum.MATRIX]: '矩阵格',
  [SurveyOptionQuotaTypeEnum.BOOKING]: '预约时段',
  [SurveyOptionQuotaTypeEnum.CROSS]: '交叉配额'
}

const message = useMessage()
const { survey, questions, readonly, setting } = useSettingContext()

const loading = ref(false)
const failed = ref(false)
const list = ref<SurveyOptionQuotaRespVO[]>([])
const checkedIds = ref<number[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  questionKey: props.questionKey
})
const reconcileVisible = ref(false)
const reconcileList = ref<SurveyOptionQuotaReconcileRespVO[]>([])
const tableRef = ref<TableInstance>()
const optionFormRef = ref<InstanceType<typeof SurveyQuotaOptionForm>>()
const bookingFormRef = ref<InstanceType<typeof SurveyQuotaBookingForm>>()
const crossFormRef = ref<InstanceType<typeof SurveyQuotaCrossForm>>()
const fullTextFormRef = ref<InstanceType<typeof SurveyQuotaFullTextForm>>()
const limitFormRef = ref<InstanceType<typeof SurveyQuotaLimitForm>>()
const pageList = computed(() => {
  const start = (queryParams.pageNo - 1) * queryParams.pageSize
  return list.value.slice(start, start + queryParams.pageSize)
})
const hasBooking = computed(() =>
  questions.value.some(({ question }) => question.type === SurveyQuestionTypeEnum.BOOKING)
)
const collecting = computed(() => survey.value.status === SurveyStatusEnum.COLLECTING)

/** 查询名额 */
async function getList() {
  loading.value = true
  failed.value = false
  try {
    const data = await getSurveyOptionQuotaList(
      setting.value.surveyId,
      queryParams.questionKey || undefined
    )
    tableRef.value?.clearSelection()
    list.value = data
    // 当前页已不存在时，回到最后一页
    const lastPage = Math.max(1, Math.ceil(data.length / queryParams.pageSize))
    queryParams.pageNo = Math.min(queryParams.pageNo, lastPage)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  return getList()
}

/** 获取题目名称；交叉配额包含两道题 */
function getQuestionLabel(key: string) {
  return (splitCrossKey(key) ?? [key])
    .map(
      (questionKey) =>
        questions.value.find((item) => item.key === questionKey)?.label ?? questionKey
    )
    .join(' × ')
}

/** 获取题目的满额提示文案；题目已从问卷移除时返回空串 */
function getFullText(key: string) {
  const question = questions.value.find((item) => item.key === key)?.question
  return question ? getQuotaFullText(question) || SURVEY_DEFAULT_QUOTA_FULL_TEXT : ''
}

/** 获取名额名称 */
function getSlotLabel(row: SurveySlot) {
  return getQuotaLabel(row, questions.value)
}

/** 获取校准结果的名额名称 */
function getReconcileLabel(row: SurveyOptionQuotaReconcileRespVO) {
  return row.type === SurveyOptionQuotaTypeEnum.CROSS
    ? getSlotLabel(row)
    : `${getQuestionLabel(row.questionKey)}：${getSlotLabel(row)}`
}

/** 多选框选中数据 */
function handleSelectionChange(rows: SurveyOptionQuotaRespVO[]) {
  checkedIds.value = rows.map((item) => item.id)
}

/** 删除名额 */
async function handleDelete(ids: number[]) {
  const used = list.value.some((item) => ids.includes(item.id) && item.usedCount > 0)
  if (used) {
    message.warning('已被占用的名额不能删除，可以把上限调至已用数，不再接受新的占用')
    return
  }
  try {
    await message.delConfirm('删除后对应选项不再限制名额，预约时段将不能再选择，确定删除吗？')
  } catch {
    return
  }
  loading.value = true
  try {
    await deleteSurveyOptionQuotaList(setting.value.surveyId, ids)
    message.success('删除成功')
    await getList()
  } finally {
    loading.value = false
  }
}

/** 校准已用数量 */
async function handleReconcile() {
  try {
    await message.confirm('将按有效答卷重新统计已用名额，确定校准吗？')
  } catch {
    return
  }
  loading.value = true
  try {
    const data = await reconcileSurveyOptionQuota(setting.value.surveyId)
    await getList()
    if (data.length === 0) {
      message.success('已用名额准确，无需调整')
    } else {
      reconcileList.value = data
      reconcileVisible.value = true
    }
  } finally {
    loading.value = false
  }
}

/** 从体检等入口再次进入时，切换到指定题目 */
watch(
  () => props.questionKey,
  (value) => {
    if (value && value !== queryParams.questionKey) {
      queryParams.questionKey = value
      handleQuery()
    }
  }
)

/** 初始化 */
onMounted(getList)
</script>

<template>
  <SurveySettingPanel
    title="名额与预约"
    description="名额保存后立即生效。未设置名额的选项不限量；预约题必须先生成时段才能填写"
  >
    <template #extra>
      <template v-if="!readonly">
        <ElButton type="primary" @click="optionFormRef?.open()">设置名额</ElButton>
        <ElButton
          :disabled="!hasBooking"
          :title="hasBooking ? '' : '问卷中没有预约题'"
          @click="bookingFormRef?.open(queryParams.questionKey)"
        >
          生成预约时段
        </ElButton>
        <ElButton @click="crossFormRef?.open()">添加交叉配额</ElButton>
        <ElButton
          :disabled="collecting || list.length === 0"
          :title="collecting ? '请先暂停收集，再校准名额' : ''"
          @click="handleReconcile"
        >
          校准已用
        </ElButton>
      </template>
    </template>

    <div class="mb-12px flex flex-wrap items-center gap-12px">
      <ElSelect
        v-model="queryParams.questionKey"
        clearable
        filterable
        placeholder="全部题目"
        class="!w-300px"
        @change="handleQuery"
      >
        <ElOption v-for="item in questions" :key="item.key" :label="item.label" :value="item.key" />
      </ElSelect>
      <ElButton @click="getList"><Icon icon="ep:refresh" class="mr-5px" />刷新</ElButton>
      <template v-if="!readonly && checkedIds.length > 0">
        <ElButton
          :disabled="checkedIds.length > MAX_BATCH"
          :title="checkedIds.length > MAX_BATCH ? `单次最多修改 ${MAX_BATCH} 个` : ''"
          @click="limitFormRef?.open(list.filter((item) => checkedIds.includes(item.id)))"
        >
          批量修改上限（{{ checkedIds.length }}）
        </ElButton>
        <ElButton type="danger" plain class="!ml-0" @click="handleDelete(checkedIds)">
          批量删除
        </ElButton>
      </template>
      <span v-if="!readonly && collecting" class="text-12px text-[var(--el-text-color-secondary)]">
        问卷收集中，校准已用名额需要先暂停
      </span>
    </div>

    <ElResult v-if="failed" icon="error" title="名额加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="pageList"
        row-key="id"
        empty-text="还没有设置名额"
        @selection-change="handleSelectionChange"
      >
        <ElTableColumn v-if="!readonly" type="selection" width="44" reserve-selection />
        <ElTableColumn label="题目" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ getQuestionLabel(row.questionKey) }}</template>
        </ElTableColumn>
        <ElTableColumn label="类型" width="100">
          <template #default="{ row }">
            <ElTag v-if="row.type === SurveyOptionQuotaTypeEnum.CROSS" size="small">
              {{ SLOT_TYPES[row.type] }}
            </ElTag>
            <template v-else>{{ SLOT_TYPES[row.type] }}</template>
          </template>
        </ElTableColumn>
        <ElTableColumn label="选项或时段" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getSlotLabel(row) }}
            <ElTag v-if="row.removed" type="info" size="small" class="ml-6px">已移除</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="已用 / 上限" width="150">
          <template #default="{ row }">
            {{ row.usedCount }} / {{ row.limitCount }}
            <ElTag v-if="row.limitCount === 0" type="info" size="small" class="ml-6px">
              已关闭
            </ElTag>
            <ElTag
              v-else-if="row.usedCount > row.limitCount"
              type="warning"
              size="small"
              class="ml-6px"
            >
              超额
            </ElTag>
            <ElTag
              v-else-if="row.usedCount === row.limitCount"
              type="danger"
              size="small"
              class="ml-6px"
            >
              已满
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="满额后" width="90">
          <template #default="{ row }">
            {{
              row.fullStrategy === SurveyQuotaFullStrategyEnum.STOP_COLLECT
                ? '停止收集'
                : '不可再选'
            }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="满额提示" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ getFullText(row.questionKey) || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn v-if="!readonly" label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="limitFormRef?.open([row])"> 修改 </ElButton>
            <ElButton
              link
              type="primary"
              :disabled="!getFullText(row.questionKey)"
              @click="fullTextFormRef?.open(row.questionKey)"
            >
              满额提示
            </ElButton>
            <ElButton
              link
              type="danger"
              :disabled="row.usedCount > 0"
              :title="row.usedCount > 0 ? '已被占用，不能删除' : ''"
              @click="handleDelete([row.id])"
            >
              删除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <Pagination
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        :total="list.length"
      />
    </template>
  </SurveySettingPanel>

  <!-- 弹窗 -->
  <SurveyQuotaOptionForm ref="optionFormRef" @success="getList" />
  <SurveyQuotaBookingForm ref="bookingFormRef" @success="getList" />
  <SurveyQuotaCrossForm ref="crossFormRef" @success="getList" />
  <SurveyQuotaFullTextForm ref="fullTextFormRef" />
  <SurveyQuotaLimitForm ref="limitFormRef" @success="getList" />
  <Dialog v-model="reconcileVisible" title="校准结果" width="680">
    <ElTable :data="reconcileList" max-height="400">
      <ElTableColumn label="名额" min-width="260" show-overflow-tooltip>
        <template #default="{ row }">{{ getReconcileLabel(row) }}</template>
      </ElTableColumn>
      <ElTableColumn prop="before" label="校准前" width="90" />
      <ElTableColumn prop="after" label="校准后" width="90" />
      <ElTableColumn label="上限" width="110">
        <template #default="{ row }">
          <span :class="row.after > row.limitCount ? 'text-[var(--el-color-warning)]' : ''">
            {{ row.limitCount }}{{ row.after > row.limitCount ? '（超额）' : '' }}
          </span>
        </template>
      </ElTableColumn>
    </ElTable>
  </Dialog>
</template>
