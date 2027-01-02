<!-- 数据：答卷列表 -->
<script lang="ts" setup>
import type { FilterForm } from '../utils'
import type { SurveyAnswerPageReqVO, SurveyAnswerRespVO } from '@/api/survey/answer'
import type { SurveyQuestion } from '@/api/survey/types'
import type { AnswerPrintTemplate } from '@/views/survey/components/print'

import {
  checkInSurveyAnswer,
  deleteSurveyAnswer,
  exportSurveyAnswerWord,
  getSurveyAnswerListByIds,
  getSurveyAnswerPage
} from '@/api/survey/answer'
import { getErrorMessage } from '@/config/axios/error'
import { TableColumnSetting } from '@/components/table'
import {
  DICT_TYPE,
  SurveyAnswerAuditStatusEnum,
  SurveyAnswerAuditStatusOptions,
  SurveyAnswerFilterLogicEnum,
  SurveyAnswerStatusEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, defaultShortcuts, formatDate, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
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
import DataAnswerAuditForm from './answer-audit-form.vue'
import DataAnswerCell from './answer-cell.vue'
import DataAnswerCheckInDialog from './answer-check-in-dialog.vue'
import DataAnswerDetail from './answer-detail.vue'
import DataAnswerExport from './answer-export.vue'
import DataAnswerFilter from './answer-filter.vue'
import DataAnswerForm from './answer-form.vue'
import DataAnswerImport from './answer-import.vue'
import DataAnswerRecycle from './answer-recycle.vue'
import DataAnswerStatusForm from './answer-status-form.vue'
import DataAnswerWordTemplate from './answer-word-template.vue'

defineOptions({ name: 'SurveyDataAnswer' })

/** 固定列 */
interface FixedColumn {
  prop: string // 列标识
  label: string // 列名
  visible?: boolean // 是否默认展示，默认展示
  feature?: 'audit' | 'checkIn' | 'switchScreen' // 所属功能，没有开启且没有相关数据时隐藏
  exportKeys?: string[] // 对应的导出列，与 prop 相同时省略
}

const DEFAULT_QUESTION_COLUMNS = 8 // 默认展示的题目列数
const MAX_BATCH = 500 // 单次最多处理的答卷数
const MAX_PRINT = 100 // 单次最多打印的答卷数
const CHECK_IN_OPTIONS = [
  { label: '未核销', value: false },
  { label: '已核销', value: true }
]
const FIXED_COLUMNS: FixedColumn[] = [
  { prop: '$endTime', label: '提交时间' },
  { prop: '$user', label: '提交人' },
  { prop: '$dept', label: '部门' },
  { prop: '$channel', label: '渠道' },
  { prop: '$status', label: '状态' },
  { prop: '$auditStatus', label: '审核状态', feature: 'audit' },
  { prop: '$duration', label: '用时' },
  { prop: '$switchScreenCount', label: '切屏次数', feature: 'switchScreen' },
  { prop: '$checkInCode', label: '核销码', feature: 'checkIn' },
  { prop: '$checkInTime', label: '核销时间', feature: 'checkIn' },
  { prop: '$score', label: '测评得分', exportKeys: ['$totalScore', '$levelName'] },
  { prop: '$ipRegion', label: 'IP 归属地', visible: false },
  { prop: '$os', label: '操作系统', visible: false },
  { prop: '$browser', label: '浏览器', visible: false },
  { prop: '$version', label: '版本', visible: false },
  { prop: '$remark', label: '处理备注', visible: false, exportKeys: ['$reviewRemark'] }
]

/** 题目列的单元格 */
interface AnswerCell {
  question: SurveyQuestion // 答卷所属版本的题目
  value: unknown // 答案
  text: string // 答案文本
}

const message = useMessage()
const {
  anonymous,
  collectSetting,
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
  auditStatus: undefined as number | undefined,
  checkedIn: undefined as boolean | undefined,
  checkInCode: undefined as string | undefined,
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
const auditFormRef = ref<InstanceType<typeof DataAnswerAuditForm>>()
const wordTemplateRef = ref<InstanceType<typeof DataAnswerWordTemplate>>()
const checkInDialogRef = ref<InstanceType<typeof DataAnswerCheckInDialog>>()
const existing = reactive({ audit: false, checkIn: false, switchScreen: false }) // 查询过的答卷是否包含各功能的数据，关闭设置后仍可查看

const questionFilterDisabled = computed(() => !isQuestionFilterSupported(queryParams.status))
const canUpdate = computed(
  () => canWriteSurvey(survey.value.permissionLevel) && checkPermi(['survey:answer:update'])
)
const canDelete = computed(
  () => isSurveyOwner(survey.value.permissionLevel) && checkPermi(['survey:answer:delete'])
)
const canExport = computed(() => checkPermi(['survey:answer:export']))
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
const features = computed(() => ({
  audit: !!collectSetting.value?.auditEnabled || existing.audit,
  checkIn: !!collectSetting.value?.checkInEnabled || existing.checkIn,
  switchScreen: !!collectSetting.value?.switchScreenMonitorEnabled || existing.switchScreen
})) // 各功能的筛选、列与操作是否展示
const fixedColumns = computed(() =>
  FIXED_COLUMNS.filter(({ feature }) => !feature || features.value[feature])
)
const actionWidth = computed(
  () =>
    190 +
    (canUpdate.value && features.value.audit ? 110 : 0) +
    (canUpdate.value && features.value.checkIn ? 45 : 0)
) // 操作列宽度
const settingColumns = computed(() => [...fixedColumns.value, ...questionColumns.value])
const visibleExportColumns = computed(() => [
  '$id',
  ...fixedColumns.value
    .filter(({ prop }) => isVisible(prop))
    .flatMap(({ exportKeys, prop }) => exportKeys ?? [prop]),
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

/** 获取审核状态选项 */
function getAuditOption(auditStatus: number) {
  return SurveyAnswerAuditStatusOptions.find((item) => item.value === auditStatus)
}

/** 按表单内容构建查询参数 */
function buildParams(filters?: string): SurveyAnswerPageReqVO {
  return {
    ...queryParams,
    surveyId: surveyId.value,
    checkInCode: queryParams.checkInCode?.trim() || undefined,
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
    updateExisting(data.list)
    list.value = data.list
    total.value = data.total
    appliedParams.value = params
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 更新答卷包含的功能数据；只增加不移除，避免筛选后列与条件消失 */
function updateExisting(rows: SurveyAnswerRespVO[]) {
  existing.audit ||= rows.some((item) => item.auditStatus !== SurveyAnswerAuditStatusEnum.NONE)
  existing.checkIn ||= rows.some((item) => !!item.checkInCode || !!item.checkInTime)
  existing.switchScreen ||= rows.some((item) => item.switchScreenCount > 0)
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
    auditStatus: undefined,
    checkedIn: undefined,
    checkInCode: undefined,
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

/** 审核；没有指定审核结果时，在弹窗中选择 */
function handleAudit(rows: SurveyAnswerRespVO[], auditStatus?: number) {
  if (rows.length > MAX_BATCH) {
    message.warning(`单次最多处理 ${MAX_BATCH} 份答卷`)
    return
  }
  auditFormRef.value?.open(rows, auditStatus)
}

/** 是否可以核销；待审核、审核不通过的答卷不能核销 */
function isCheckInable(row: SurveyAnswerRespVO) {
  return (
    row.status === SurveyAnswerStatusEnum.VALID &&
    !row.anonymous &&
    !row.checkInTime &&
    (row.auditStatus === SurveyAnswerAuditStatusEnum.NONE ||
      row.auditStatus === SurveyAnswerAuditStatusEnum.APPROVED)
  )
}

/** 核销单份答卷 */
async function handleCheckIn(row: SurveyAnswerRespVO) {
  try {
    await message.confirm(`确定核销答卷 ${row.checkInCode ?? row.id} 吗？核销后不能撤销`)
  } catch {
    return
  }
  actionLoading.value = true
  try {
    await checkInSurveyAnswer({ surveyId: surveyId.value, answerId: row.id })
    message.success('核销成功')
  } catch (error) {
    message.error(getErrorMessage(error, '核销失败，请稍后重试'))
  } finally {
    actionLoading.value = false
  }
  // 核销失败可能是已被他人核销，同样刷新
  await handleChanged()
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

/** Word 套打；没有上传模板时，提示并打开模板配置 */
async function handleWordPrint(ids: number[]) {
  if (!collectSetting.value?.wordPrintTemplateUrl) {
    message.warning('还没有配置 Word 模板，请先上传')
    wordTemplateRef.value?.open()
    return
  }
  if (ids.length > MAX_PRINT) {
    message.warning(`单次最多套打 ${MAX_PRINT} 份答卷`)
    return
  }
  actionLoading.value = true
  try {
    const data = await exportSurveyAnswerWord({ surveyId: surveyId.value, ids })
    const { title } = survey.value
    if (ids.length > 1) {
      download.zip(data, `${title}_Word套打.zip`)
    } else {
      // 数据库编号反映提交先后，匿名问卷的文件名不包含编号
      download.word(data, `${title}_答卷${anonymous.value ? 1 : ids[0]}.docx`)
    }
  } finally {
    actionLoading.value = false
  }
}

/** 批量打印与 Word 模板配置 */
function handlePrintCommand(command: 'word' | 'word-template' | AnswerPrintTemplate) {
  const ids = selection.value.map((item) => item.id)
  switch (command) {
    case 'word':
      return handleWordPrint(ids)
    case 'word-template':
      return wordTemplateRef.value?.open()
    default:
      return handlePrint(command, ids)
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
      <ElFormItem v-if="features.audit" label="审核状态">
        <ElSelect
          v-model="queryParams.auditStatus"
          clearable
          placeholder="全部审核状态"
          class="!w-140px"
        >
          <ElOption
            v-for="item in SurveyAnswerAuditStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <template v-if="features.checkIn">
        <ElFormItem label="核销状态">
          <ElSelect
            v-model="queryParams.checkedIn"
            clearable
            placeholder="全部核销状态"
            class="!w-140px"
          >
            <ElOption
              v-for="item in CHECK_IN_OPTIONS"
              :key="item.label"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="核销码">
          <ElInput
            v-model="queryParams.checkInCode"
            clearable
            maxlength="32"
            placeholder="请输入核销码"
            class="!w-160px"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
      </template>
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
        <ElButton
          v-if="features.audit"
          class="!ml-0"
          :disabled="invalidatable.length === 0"
          @click="handleAudit(invalidatable)"
        >
          批量审核
        </ElButton>
        <ElButton v-if="features.checkIn" class="!ml-0" @click="checkInDialogRef?.open()">
          <Icon icon="ep:full-screen" class="mr-5px" />扫码核销
        </ElButton>
      </template>
      <ElDropdown @command="handlePrintCommand">
        <ElButton :loading="actionLoading">批量打印</ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="registration" :disabled="selection.length === 0">
              报名表
            </ElDropdownItem>
            <ElDropdownItem command="evaluation" :disabled="selection.length === 0">
              测评报告
            </ElDropdownItem>
            <ElDropdownItem v-if="canExport" command="word" :disabled="selection.length === 0">
              批量 Word 套打（.zip）
            </ElDropdownItem>
            <ElDropdownItem command="word-template" divided>配置 Word 模板</ElDropdownItem>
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
        <ElTableColumn
          v-if="features.audit && isVisible('$auditStatus')"
          label="审核状态"
          width="100"
        >
          <template #default="{ row }">
            <ElTag
              v-if="row.auditStatus !== SurveyAnswerAuditStatusEnum.NONE"
              :type="getAuditOption(row.auditStatus)?.tagType"
            >
              {{ getAuditOption(row.auditStatus)?.label }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn v-if="isVisible('$duration')" label="用时" width="120">
          <template #default="{ row }">{{ formatAnswerDuration(row.duration) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="features.switchScreen && isVisible('$switchScreenCount')"
          label="切屏次数"
          width="90"
        >
          <template #default="{ row }">
            <ElTag v-if="row.switchScreenCount > 0" type="warning">{{
              row.switchScreenCount
            }}</ElTag>
            <template v-else>0</template>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="features.checkIn && isVisible('$checkInCode')"
          label="核销码"
          prop="checkInCode"
          width="130"
        />
        <ElTableColumn
          v-if="features.checkIn && isVisible('$checkInTime')"
          label="核销时间"
          width="170"
        >
          <template #default="{ row }">
            <template v-if="row.checkInTime">{{ formatDateTime(row.checkInTime) }}</template>
            <ElTag v-else-if="row.checkInCode" type="info">未核销</ElTag>
          </template>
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
        <ElTableColumn label="操作" :width="actionWidth" fixed="right">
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
            <template
              v-if="canUpdate && features.audit && row.status === SurveyAnswerStatusEnum.VALID"
            >
              <ElButton
                v-if="row.auditStatus !== SurveyAnswerAuditStatusEnum.APPROVED"
                link
                type="success"
                @click="handleAudit([row], SurveyAnswerAuditStatusEnum.APPROVED)"
              >
                通过
              </ElButton>
              <ElButton
                v-if="row.auditStatus !== SurveyAnswerAuditStatusEnum.REJECTED && !row.checkInTime"
                link
                type="warning"
                @click="handleAudit([row], SurveyAnswerAuditStatusEnum.REJECTED)"
              >
                不通过
              </ElButton>
            </template>
            <ElButton
              v-if="canUpdate && features.checkIn && isCheckInable(row)"
              link
              type="primary"
              :disabled="actionLoading"
              @click="handleCheckIn(row)"
            >
              核销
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
      :audit-visible="features.audit"
      :can-delete="canDelete"
      :can-export="canExport"
      :can-update="canUpdate"
      :check-in-visible="features.checkIn"
      :printing="actionLoading"
      :switch-screen-visible="features.switchScreen"
      @audit="handleAudit"
      @check-in="handleCheckIn"
      @delete="handleDelete"
      @edit="handleForm"
      @print="handlePrint"
      @print-word="handleWordPrint"
      @status="handleStatus"
    />
    <DataAnswerStatusForm ref="statusFormRef" @success="handleChanged" />
    <DataAnswerAuditForm ref="auditFormRef" @success="handleChanged" />
    <DataAnswerCheckInDialog ref="checkInDialogRef" @success="handleChanged" />
    <DataAnswerForm ref="formRef" @success="handleChanged" />
    <DataAnswerImport ref="importRef" @success="handleChanged" />
    <DataAnswerWordTemplate ref="wordTemplateRef" />
    <SurveyPrint ref="printRef" />
  </div>
</template>
