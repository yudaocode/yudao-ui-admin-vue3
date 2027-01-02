<!-- 数据：答卷列表 -->
<script lang="ts" setup>
import type { FilterForm } from '../utils'
import type { SurveyAnswerPageReqVO, SurveyAnswerRespVO } from '@/api/survey/answer'
import type { SurveyQuestion } from '@/api/survey/types'
import type { AnswerPrintTemplate } from '@/views/survey/components/print'

import {
  deleteSurveyAnswer,
  getSurveyAnswerListByIds,
  getSurveyAnswerPage
} from '@/api/survey/answer'
import { TableColumnSetting } from '@/components/table'
import {
  DICT_TYPE,
  SurveyAnswerFilterLogicEnum,
  SurveyAnswerStatusEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, defaultShortcuts, formatDate, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { SurveyPrint } from '@/views/survey/components/print'
import { getQuestionMap, readKey } from '@/views/survey/components/schema'
import {
  canWriteSurvey,
  formatAnswer,
  formatAnswerDuration,
  formatStatNumber,
  isSurveyOwner,
  maskUserName
} from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import {
  isFilterComplete,
  isFilterRangeReversed,
  isQuestionFilterSupported,
  toAnswerFilter
} from '../utils'
import DataAnswerCell from './answer-cell.vue'
import DataAnswerDetail from './answer-detail.vue'
import DataAnswerExport from './answer-export.vue'
import DataAnswerFilter from './answer-filter.vue'
import DataAnswerForm from './answer-form.vue'
import DataAnswerImport from './answer-import.vue'
import DataAnswerRecycle from './answer-recycle.vue'
import DataAnswerStatusForm from './answer-status-form.vue'

defineOptions({ name: 'SurveyDataAnswer' })

const DEFAULT_QUESTION_COLUMNS = 8 // 默认展示的题目列数
const MAX_BATCH = 500 // 单次最多处理的答卷数
const MAX_PRINT = 100 // 单次最多打印的答卷数
const FIXED_COLUMNS = [
  { prop: '$endTime', label: '提交时间' },
  { prop: '$user', label: '提交人' },
  { prop: '$dept', label: '部门' },
  { prop: '$channel', label: '渠道' },
  { prop: '$status', label: '状态' },
  { prop: '$duration', label: '用时' },
  { prop: '$score', label: '测评得分', exportKeys: ['$totalScore', '$levelName'] },
  { prop: '$ipRegion', label: 'IP 归属地', visible: false },
  { prop: '$os', label: '操作系统', visible: false },
  { prop: '$browser', label: '浏览器', visible: false },
  { prop: '$version', label: '版本', visible: false },
  { prop: '$remark', label: '处理备注', visible: false, exportKeys: ['$reviewRemark'] }
] // exportKeys 为对应的导出列，与 prop 相同时省略

/** 题目列的单元格 */
interface AnswerCell {
  question: SurveyQuestion // 答卷所属版本的题目
  value: unknown // 答案
  text: string // 答案文本
}

const message = useMessage()
const {
  columns,
  getChannelName,
  getSchema,
  loadAreas,
  loadOverview,
  loadSchemas,
  overview,
  preset,
  survey,
  questions,
  resolveArea,
  surveyId
} = useDataContext()

const recycled = ref(false) // 是否展示回收站
const loading = ref(false)
const actionLoading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyAnswerRespVO[]>([])
const selection = ref<SurveyAnswerRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  status: preset.value?.status,
  channelCode: preset.value?.channelCode,
  endTime: [] as string[]
})
const appliedParams = shallowRef<SurveyAnswerPageReqVO>() // 已生效的条件，即当前列表对应的条件，用于翻页与导出
let submittedParams: SurveyAnswerPageReqVO | undefined // 最近一次提交的条件，查询失败时用于重试
const masked = ref(false) // 是否脱敏显示，只影响列表展示
const filterForms = ref<FilterForm[]>([])
const filterLogic = ref<string>(SurveyAnswerFilterLogicEnum.AND)
const focusKey = ref(preset.value?.questionKey) // 从统计跳转时固定展示的题目
const tableRef = ref<{ clearSelection: () => void }>()
const columnRef = ref<InstanceType<typeof TableColumnSetting>>()
const detailRef = ref<InstanceType<typeof DataAnswerDetail>>()
const statusFormRef = ref<InstanceType<typeof DataAnswerStatusForm>>()
const formRef = ref<InstanceType<typeof DataAnswerForm>>()
const importRef = ref<InstanceType<typeof DataAnswerImport>>()
const printRef = ref<InstanceType<typeof SurveyPrint>>()

const questionFilterDisabled = computed(() => !isQuestionFilterSupported(queryParams.status))
const canUpdate = computed(
  () => canWriteSurvey(survey.value.permissionLevel) && checkPermi(['survey:answer:update'])
)
const canDelete = computed(
  () => isSurveyOwner(survey.value.permissionLevel) && checkPermi(['survey:answer:delete'])
)
const canCreate = computed(() => canUpdate.value && !!survey.value.version) // 发布后才能补录与导入
const questionColumns = computed(() => {
  let visibleCount = 0
  return columns.value.map((column) => ({
    ...column,
    prop: column.rowKey ? `${column.key}.${column.rowKey}` : column.key,
    label: column.removed ? `${column.title}（已删除）` : column.title,
    visible: !column.removed && ++visibleCount <= DEFAULT_QUESTION_COLUMNS
  }))
})
const settingColumns = computed(() => [...FIXED_COLUMNS, ...questionColumns.value])
const visibleExportColumns = computed(() => [
  '$id',
  ...FIXED_COLUMNS.filter(({ prop }) => isVisible(prop)).flatMap(
    ({ exportKeys, prop }) => exportKeys ?? [prop]
  ),
  ...questionColumns.value.filter(({ key, prop }) => isVisible(prop, key)).map(({ key }) => key)
]) // 当前表格可见列对应的导出列；编号列固定展示
const answerCells = computed(() => {
  const result = new Map<number, Record<string, AnswerCell>>()
  for (const row of list.value) {
    const schema = getSchema(row.version)
    const questionMap = schema && getQuestionMap(schema)
    const cells: Record<string, AnswerCell> = {}
    for (const { key, prop, rowKey } of questionColumns.value) {
      const question = questionMap?.get(key)
      if (question) {
        const value = readKey(row.answers, key)
        cells[prop] = {
          question,
          value,
          text: formatAnswer(question, value, { rowKey, resolveArea, masked: masked.value })
        }
      }
    }
    result.set(row.id, cells)
  }
  return result
}) // 答卷编号 → 列 → 单元格
const invalidatable = computed(() =>
  selection.value.filter((item) => item.status === SurveyAnswerStatusEnum.VALID)
)
const recoverable = computed(() =>
  selection.value.filter((item) => item.status === SurveyAnswerStatusEnum.INVALID)
)

/** 列是否展示 */
function isVisible(prop: string, questionKey?: string) {
  return !!columnRef.value?.isVisible(prop) || (!!questionKey && questionKey === focusKey.value)
}

/** 按表单内容构建查询参数 */
function buildParams(filters?: string): SurveyAnswerPageReqVO {
  return {
    ...queryParams,
    surveyId: surveyId.value,
    endTime: queryParams.endTime?.length ? [...queryParams.endTime] : undefined,
    filters,
    filterLogic: filters ? filterLogic.value : undefined
  }
}

/** 查询列表，使用最近一次提交的条件；查询成功后条件才生效 */
async function getList() {
  if (!submittedParams) {
    return
  }
  const params: SurveyAnswerPageReqVO = {
    ...submittedParams,
    pageNo: queryParams.pageNo,
    pageSize: queryParams.pageSize
  }
  loading.value = true
  failed.value = false
  try {
    const data = await getSurveyAnswerPage(params)
    await loadSchemas(data.list.map((item) => item.version))
    list.value = data.list
    total.value = data.total
    appliedParams.value = params
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 翻页，沿用已生效的条件，不带入表单里还没有查询的修改 */
function handlePageChange() {
  submittedParams = appliedParams.value
  return getList()
}

/** 搜索按钮操作 */
function handleQuery() {
  const forms = questionFilterDisabled.value ? [] : filterForms.value
  const filters = forms.map((form) => ({
    form,
    question: questions.value.find((item) => item.key === form.questionKey)?.question
  }))
  if (filters.some(({ form, question }) => !isFilterComplete(form, question))) {
    message.warning('请补全或移除未填写完整的题目条件')
    return
  }
  if (filters.some(({ form, question }) => isFilterRangeReversed(form, question!))) {
    message.warning('题目条件的起始值不能大于结束值')
    return
  }
  queryParams.pageNo = 1
  clearSelection()
  submittedParams = buildParams(
    filters.length
      ? JSON.stringify(filters.map(({ form, question }) => toAnswerFilter(form, question!)))
      : undefined
  )
  return getList()
}

/** 重置按钮操作 */
function resetQuery() {
  Object.assign(queryParams, {
    status: undefined,
    channelCode: undefined,
    endTime: []
  })
  filterForms.value = []
  filterLogic.value = SurveyAnswerFilterLogicEnum.AND
  focusKey.value = undefined
  return handleQuery()
}

/** 清空选中 */
function clearSelection() {
  selection.value = []
  tableRef.value?.clearSelection()
}

/** 答卷变更后刷新列表与概览 */
async function handleChanged() {
  clearSelection()
  await Promise.all([getList(), loadOverview(), detailRef.value?.refresh()])
}

/** 新增或编辑答卷 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 作废或恢复 */
function handleStatus(status: number, rows: SurveyAnswerRespVO[]) {
  if (rows.length > MAX_BATCH) {
    message.warning(`单次最多处理 ${MAX_BATCH} 份答卷`)
    return
  }
  statusFormRef.value?.open(status, rows)
}

/** 删除，移入回收站 */
async function handleDelete(row: SurveyAnswerRespVO) {
  try {
    await message.delConfirm(
      `确定将${row.anonymous ? '该答卷' : `答卷 ${row.id} `}移入回收站吗？移入后不计入统计，可以在回收站中恢复`
    )
  } catch {
    return
  }
  actionLoading.value = true
  try {
    await deleteSurveyAnswer(row.id)
    message.success('已移入回收站')
    detailRef.value?.close()
    if (list.value.length === 1 && queryParams.pageNo > 1) {
      queryParams.pageNo--
    }
    await handleChanged()
  } finally {
    actionLoading.value = false
  }
}

/** 打印答卷，按列表中的选择顺序 */
async function handlePrint(template: AnswerPrintTemplate, ids: number[]) {
  if (ids.length > MAX_PRINT) {
    message.warning(`单次最多打印 ${MAX_PRINT} 份答卷`)
    return
  }
  actionLoading.value = true
  try {
    const data = await getSurveyAnswerListByIds(surveyId.value, ids)
    const answers = ids
      .flatMap((id) => data.filter((item) => item.id === id))
      .filter((item) => template === 'registration' || !!item.evaluation)
    if (answers.length === 0) {
      message.warning(template === 'evaluation' ? '所选答卷没有测评结果' : '所选答卷已不存在')
      return
    }
    if (answers.length < ids.length) {
      message.warning(`${ids.length - answers.length} 份答卷已删除或没有测评结果，不会打印`)
    }
    await loadAddressNames()
    await printRef.value?.printAnswers({
      title: survey.value.title,
      template,
      answers,
      resolveArea
    })
  } finally {
    actionLoading.value = false
  }
}

/** 问卷有省市区题时加载地区名称 */
async function loadAddressNames() {
  if (questions.value.some((item) => item.question.type === SurveyQuestionTypeEnum.ADDRESS)) {
    await loadAreas()
  }
}

/** 所选状态不支持题目条件时移除已添加的条件 */
watch(questionFilterDisabled, (disabled) => {
  if (disabled) {
    filterForms.value = []
  }
})

/** 初始化 */
onMounted(async () => {
  preset.value = undefined
  await Promise.all([handleQuery(), loadAddressNames()])
})
</script>

<template>
  <div v-if="canDelete" class="px-16px pt-16px">
    <ElRadioGroup v-model="recycled">
      <ElRadioButton :value="false">正常答卷</ElRadioButton>
      <ElRadioButton :value="true">回收站</ElRadioButton>
    </ElRadioGroup>
  </div>
  <DataAnswerRecycle v-if="canDelete && recycled" @success="handleChanged" />
  <!-- 切换到回收站时保留筛选条件与列设置 -->
  <div v-show="!canDelete || !recycled" class="p-16px">
    <!-- 筛选 -->
    <ElForm :inline="true" class="-mb-6px">
      <ElFormItem label="状态">
        <ElSelect v-model="queryParams.status" clearable placeholder="全部状态" class="!w-140px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SURVEY_ANSWER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="渠道">
        <ElSelect
          v-model="queryParams.channelCode"
          clearable
          filterable
          allow-create
          placeholder="选择或输入渠道码"
          class="!w-180px"
        >
          <ElOption
            v-for="item in overview?.channels"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="提交时间">
        <ElDatePicker
          v-model="queryParams.endTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="DEFAULT_TIME_RANGE"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
      </ElFormItem>
    </ElForm>
    <DataAnswerFilter
      v-model="filterForms"
      v-model:logic="filterLogic"
      :disabled="questionFilterDisabled"
      class="mb-12px"
    />

    <!-- 操作 -->
    <div class="mb-12px flex flex-wrap items-center gap-8px">
      <template v-if="canCreate">
        <ElButton type="primary" @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" />新增答卷
        </ElButton>
        <ElButton class="!ml-0" @click="importRef?.open()">
          <Icon icon="ep:upload" class="mr-5px" />导入答卷
        </ElButton>
      </template>
      <template v-if="canUpdate">
        <ElButton
          class="!ml-0"
          type="danger"
          plain
          :disabled="invalidatable.length === 0"
          @click="handleStatus(SurveyAnswerStatusEnum.INVALID, invalidatable)"
        >
          批量作废
        </ElButton>
        <ElButton
          class="!ml-0"
          :disabled="recoverable.length === 0"
          @click="handleStatus(SurveyAnswerStatusEnum.VALID, recoverable)"
        >
          批量恢复
        </ElButton>
      </template>
      <ElDropdown
        :disabled="selection.length === 0"
        @command="
          (command) =>
            handlePrint(
              command,
              selection.map((item) => item.id)
            )
        "
      >
        <ElButton :disabled="selection.length === 0" :loading="actionLoading">批量打印</ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="registration">报名表</ElDropdownItem>
            <ElDropdownItem command="evaluation">测评报告</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
      <DataAnswerExport
        v-hasPermi="['survey:answer:export']"
        :ids="selection.map((item) => item.id)"
        :params="appliedParams"
        :total="loading || failed ? 0 : total"
        :visible-columns="visibleExportColumns"
      />
      <span v-if="selection.length" class="text-13px text-[var(--el-text-color-secondary)]">
        已选 {{ selection.length }} 份
        <ElButton link type="primary" @click="clearSelection">清空</ElButton>
      </span>
      <div class="ml-auto flex items-center gap-12px">
        <div class="flex items-center gap-6px text-13px">
          <Tooltip
            title="脱敏显示"
            message="隐藏列表中手机号、邮箱、身份证题与手机号格式提交人的部分内容；详情、打印与导出不受影响"
          />
          <ElSwitch v-model="masked" aria-label="脱敏显示" />
        </div>
        <TableColumnSetting
          ref="columnRef"
          :columns="settingColumns"
          :storage-key="`survey:answer:${surveyId}`"
        />
      </div>
    </div>

    <!-- 列表 -->
    <ElResult v-if="failed" icon="error" title="答卷加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="list"
        row-key="id"
        empty-text="没有符合条件的答卷"
        @selection-change="(rows) => (selection = rows)"
      >
        <ElTableColumn type="selection" width="44" fixed="left" reserve-selection />
        <ElTableColumn label="编号" prop="id" width="100" fixed="left">
          <template #default="{ row, $index }">
            <!-- 数据库编号反映提交先后，匿名答卷只展示当前页的序号 -->
            <ElButton link type="primary" @click="detailRef?.open(row.id)">
              {{ row.anonymous ? `#${$index + 1}` : row.id }}
            </ElButton>
          </template>
        </ElTableColumn>
        <ElTableColumn v-if="isVisible('$endTime')" label="提交时间" width="170">
          <template #default="{ row }">
            {{ row.anonymous ? formatDate(row.endTime) : formatDateTime(row.endTime) }}
          </template>
        </ElTableColumn>
        <ElTableColumn v-if="isVisible('$user')" label="提交人" width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.anonymous" class="text-[var(--el-text-color-secondary)]">匿名</span>
            <template v-else>
              {{ masked ? maskUserName(row.userName) : row.userName }}
            </template>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="isVisible('$dept')"
          label="部门"
          prop="deptName"
          width="120"
          show-overflow-tooltip
        />
        <ElTableColumn v-if="isVisible('$channel')" label="渠道" width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ getChannelName(row.channelCode) }}</template>
        </ElTableColumn>
        <ElTableColumn v-if="isVisible('$status')" label="状态" width="90">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.SURVEY_ANSWER_STATUS" :value="row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn v-if="isVisible('$duration')" label="用时" width="120">
          <template #default="{ row }">{{ formatAnswerDuration(row.duration) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="isVisible('$score')"
          label="测评得分"
          width="130"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            {{ formatStatNumber(row.totalScore) }} {{ row.levelName }}
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="isVisible('$ipRegion')"
          label="IP 归属地"
          prop="ipRegion"
          width="150"
          show-overflow-tooltip
        />
        <ElTableColumn v-if="isVisible('$os')" label="操作系统" prop="os" width="110" />
        <ElTableColumn v-if="isVisible('$browser')" label="浏览器" prop="browser" width="110" />
        <ElTableColumn v-if="isVisible('$version')" label="版本" width="80">
          <template #default="{ row }">V{{ row.version }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="isVisible('$remark')"
          label="处理备注"
          prop="reviewRemark"
          min-width="140"
          show-overflow-tooltip
        />
        <template v-for="column in questionColumns" :key="column.prop">
          <ElTableColumn
            v-if="isVisible(column.prop, column.key)"
            :label="column.label"
            min-width="180"
          >
            <template #header>
              <span class="block truncate" :title="column.label">{{ column.title }}</span>
              <ElTag v-if="column.removed" type="info" size="small">已删除</ElTag>
            </template>
            <template #default="{ row }">
              <DataAnswerCell
                v-if="answerCells.get(row.id)?.[column.prop]"
                v-bind="answerCells.get(row.id)![column.prop]"
              />
            </template>
          </ElTableColumn>
        </template>
        <ElTableColumn label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="detailRef?.open(row.id)">详情</ElButton>
            <ElButton
              v-if="canUpdate && row.status === SurveyAnswerStatusEnum.VALID"
              link
              type="primary"
              @click="handleForm(row.id)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="canUpdate && row.status === SurveyAnswerStatusEnum.VALID"
              link
              type="danger"
              @click="handleStatus(SurveyAnswerStatusEnum.INVALID, [row])"
            >
              作废
            </ElButton>
            <ElButton
              v-if="canUpdate && row.status === SurveyAnswerStatusEnum.INVALID"
              link
              type="primary"
              @click="handleStatus(SurveyAnswerStatusEnum.VALID, [row])"
            >
              恢复
            </ElButton>
            <ElButton
              v-if="canDelete"
              link
              type="danger"
              :disabled="actionLoading"
              @click="handleDelete(row)"
            >
              删除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <Pagination
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="handlePageChange"
      />
    </template>

    <!-- 弹窗与抽屉 -->
    <DataAnswerDetail
      ref="detailRef"
      :can-delete="canDelete"
      :can-update="canUpdate"
      :printing="actionLoading"
      @delete="handleDelete"
      @edit="handleForm"
      @print="handlePrint"
      @status="handleStatus"
    />
    <DataAnswerStatusForm ref="statusFormRef" @success="handleChanged" />
    <DataAnswerForm ref="formRef" @success="handleChanged" />
    <DataAnswerImport ref="importRef" @success="handleChanged" />
    <SurveyPrint ref="printRef" />
  </div>
</template>
