<!-- 导出答卷与附件 -->
<script lang="ts" setup>
import type { SurveyAnswerPageReqVO } from '@/api/survey/answer'
import type { FormInstance, FormRules } from 'element-plus'

import { exportSurveyAnswerAttachment, exportSurveyAnswerData } from '@/api/survey/answer'
import { cloneDeep } from '@/utils'
import {
  SurveyAnswerExportFormatEnum,
  SurveyAnswerExportFormatOptions,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { formatDate } from '@/utils/date'
import download from '@/utils/download'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerExport' })
const props = defineProps<{
  ids: number[] // 选中的答卷编号
  params?: SurveyAnswerPageReqVO // 已生效的查询参数，首次查询成功前为空
  total: number // 已生效条件下的答卷数，查询中或查询失败时为 0
  visibleColumns: string[] // 当前表格可见列对应的导出列
}>()

/** 基础信息列 */
interface BaseColumn {
  key: string // 列标识
  label: string // 列名
  identity?: boolean // 是否为身份信息，匿名问卷隐藏
  evaluation?: boolean // 是否为测评信息，非测评问卷隐藏
  setting?: 'auditEnabled' | 'checkInEnabled' | 'switchScreenMonitorEnabled' // 对应的收集设置，没有开启时默认不勾选
}

const MAX_EXPORT_COUNT = 500 // 单次最多导出的勾选答卷数
const MAX_TEMPLATE_LENGTH = 120 // 附件命名模板的最大长度
const BASE_COLUMNS: BaseColumn[] = [
  { key: '$id', label: '答卷编号', identity: true },
  { key: '$version', label: '问卷版本' },
  { key: '$status', label: '状态' },
  { key: '$auditStatus', label: '审核状态', setting: 'auditEnabled' },
  { key: '$channel', label: '渠道', identity: true },
  { key: '$user', label: '提交人', identity: true },
  { key: '$dept', label: '部门', identity: true },
  { key: '$startTime', label: '开始时间', identity: true },
  { key: '$endTime', label: '提交时间' },
  { key: '$duration', label: '用时（秒）' },
  { key: '$switchScreenCount', label: '切屏次数', setting: 'switchScreenMonitorEnabled' },
  { key: '$userIp', label: 'IP', identity: true },
  { key: '$ipRegion', label: 'IP 归属地', identity: true },
  { key: '$userAgent', label: '浏览器标识', identity: true },
  { key: '$os', label: '操作系统', identity: true },
  { key: '$browser', label: '浏览器', identity: true },
  { key: '$extValue', label: '外部参数', identity: true },
  { key: '$totalScore', label: '测评总分', evaluation: true },
  { key: '$levelName', label: '测评等级', evaluation: true },
  { key: '$checkInCode', label: '核销码', identity: true, setting: 'checkInEnabled' },
  { key: '$checkInTime', label: '核销时间', identity: true, setting: 'checkInEnabled' },
  { key: '$reviewRemark', label: '审核备注' }
]
const SCORE_OPTIONS = [
  { label: '按选项文案', value: false },
  { label: '按选项分值', value: true }
]
const TEMPLATE_VARIABLES = [
  { label: '答卷编号', value: '{serialNo}' },
  { label: '题目标题', value: '{questionTitle}' },
  { label: '提交人', value: '{userName}' },
  { label: '提交日期', value: '{submitDate}' },
  { label: '原文件名', value: '{sourceName}' }
]

const message = useMessage()
const { anonymous, collectSetting, evaluationEnabled, exportColumns, questions, survey, surveyId } =
  useDataContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData = {
  format: SurveyAnswerExportFormatEnum.EXCEL as string,
  selectedOnly: false, // 是否仅导出已勾选的答卷
  exportScore: false,
  expandMultiple: false,
  columns: [] as string[],
  attachmentNameTemplate: ''
}
const formData = ref(cloneDeep(defaultData))
const formRef = ref<FormInstance>()
const formRules: FormRules = {
  columns: [{ required: true, type: 'array', message: '请至少选择一个导出列', trigger: 'change' }]
}

const attachmentOnly = computed(
  () => formData.value.format === SurveyAnswerExportFormatEnum.ATTACHMENT
)
const isSpss = computed(() => formData.value.format === SurveyAnswerExportFormatEnum.SPSS)
const hasAttachment = computed(
  () => attachmentOnly.value || formData.value.format === SurveyAnswerExportFormatEnum.ZIP
)
const rangeOptions = computed(() => [
  {
    label: attachmentOnly.value ? '全部有效答卷的附件' : `当前筛选全部（共 ${props.total} 份）`,
    value: false,
    disabled: false
  },
  {
    label: `仅已勾选答卷（已选 ${props.ids.length} 份）`,
    value: true,
    disabled: props.ids.length === 0
  }
])
const columnGroups = computed(() => [
  {
    label: '基础信息列',
    columns: [
      ...BASE_COLUMNS.filter(
        (item) =>
          !(item.identity && anonymous.value) && !(item.evaluation && !evaluationEnabled.value)
      ),
      ...exportColumns.value.map((item) => ({ key: item.key, label: item.title }))
    ]
  },
  {
    label: '题目列',
    columns: questions.value.map((item, index) => ({
      key: item.key,
      label: item.removed ? `${item.title}（已删除）` : `${index + 1}. ${item.title}`
    }))
  }
])
const columnKeys = computed(() =>
  columnGroups.value.flatMap((group) => group.columns.map((item) => item.key))
)
const defaultColumnKeys = computed(() => {
  const uncheckedKeys = [
    ...exportColumns.value.filter((item) => !item.checked),
    ...BASE_COLUMNS.filter((item) => item.setting && !collectSetting.value?.[item.setting])
  ].map((item) => item.key)
  return columnKeys.value.filter((key) => !uncheckedKeys.includes(key))
}) // 默认勾选的列，与后端不传导出列时一致
/** 附件路径示例，命名规则同后端；优先使用问卷里的第一道附件题 */
const attachmentExample = computed(() => {
  const index = questions.value.findIndex(({ question }) =>
    [SurveyQuestionTypeEnum.UPLOAD, SurveyQuestionTypeEnum.SIGNATURE].some(
      (type) => type === question.type
    )
  )
  const serialNo = anonymous.value ? '1' : '1024'
  const sourceName = anonymous.value ? '1' : '报名表'
  const folder = attachmentOnly.value ? '' : '附件/'
  const template = formData.value.attachmentNameTemplate
  if (!template.trim()) {
    return `${folder}答卷${serialNo}/第${Math.max(index, 0) + 1}题_${sourceName}.pdf`
  }
  const variables: Record<string, string> = {
    '{serialNo}': serialNo,
    '{questionTitle}': cleanPathSegment(questions.value[index]?.title || '附件上传'),
    '{userName}': anonymous.value ? '' : '张三',
    '{submitDate}': formatDate(new Date(), 'YYYYMMDD'),
    '{sourceName}': sourceName
  }
  const segments = template
    .replace(/\{\w+\}/g, (variable) => variables[variable] ?? variable)
    .split(/[/\\]/)
  const name =
    cleanPathSegment(
      segments
        .pop()!
        .trim()
        .replace(/\.pdf$/i, '')
    ) || '1'
  return `${folder}${[...segments.map(cleanPathSegment).filter(Boolean), name].join('/')}.pdf`
})

/** 清洗一级路径：去除非法字符、首尾空白与末尾的点 */
function cleanPathSegment(text: string) {
  return text.replace(/[\\/:*?"<>|]/g, '').replace(/^\s+|[\s.]+$/g, '')
}

/** 打开导出弹窗，有勾选时默认只导出勾选的答卷 */
function handleOpen() {
  resetForm()
  formData.value.selectedOnly = props.ids.length > 0
  formData.value.columns = [...defaultColumnKeys.value]
  dialogVisible.value = true
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 是否与默认勾选的列一致 */
function isDefaultColumns(columns: string[]) {
  return (
    columns.length === defaultColumnKeys.value.length &&
    defaultColumnKeys.value.every((key) => columns.includes(key))
  )
}

/** 同步当前表格展示的列 */
function handleSyncColumns() {
  formData.value.columns = columnKeys.value.filter((key) => props.visibleColumns.includes(key))
}

/** 在附件命名模板末尾插入变量 */
function handleInsertVariable(variable: string) {
  const template = formData.value.attachmentNameTemplate + variable
  if (template.length > MAX_TEMPLATE_LENGTH) {
    message.warning(`附件命名模板不能超过 ${MAX_TEMPLATE_LENGTH} 个字符`)
    return
  }
  formData.value.attachmentNameTemplate = template
}

/** 提交导出 */
async function submitForm() {
  // 1. 校验表单与导出范围
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const { attachmentNameTemplate, columns, format, selectedOnly, ...options } = formData.value
  if (selectedOnly && props.ids.length > MAX_EXPORT_COUNT) {
    message.warning(`单次最多导出 ${MAX_EXPORT_COUNT} 份勾选的答卷`)
    return
  }
  if (!selectedOnly && !attachmentOnly.value && props.total === 0) {
    message.warning('没有符合条件的答卷')
    return
  }

  // 2. 导出并下载
  const ids = selectedOnly ? [...props.ids] : undefined
  const nameTemplate = attachmentNameTemplate.trim() ? attachmentNameTemplate : undefined
  const { title } = survey.value
  formLoading.value = true
  try {
    if (attachmentOnly.value) {
      const data = await exportSurveyAnswerAttachment(surveyId.value, ids, nameTemplate)
      download.zip(data, `${title}-附件.zip`)
    } else {
      const data = await exportSurveyAnswerData({
        ...props.params,
        ...options,
        surveyId: surveyId.value,
        format,
        ids,
        columns: isDefaultColumns(columns) ? undefined : columns,
        attachmentNameTemplate: hasAttachment.value ? nameTemplate : undefined
      })
      if (format === SurveyAnswerExportFormatEnum.CSV) {
        download.file(data, `${title}-答卷.csv`, 'text/csv;charset=utf-8')
      } else if (format === SurveyAnswerExportFormatEnum.SPSS) {
        download.zip(data, `${title}-SPSS.zip`)
      } else if (format === SurveyAnswerExportFormatEnum.ZIP) {
        download.zip(data, `${title}-答卷.zip`)
      } else {
        download.excel(data, `${title}-答卷.xlsx`)
      }
    }
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}
</script>

<template>
  <ElButton type="success" plain @click="handleOpen">导出</ElButton>

  <Dialog v-model="dialogVisible" title="导出答卷" width="760px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElFormItem label="导出格式" prop="format">
        <ElRadioGroup v-model="formData.format">
          <ElRadioButton
            v-for="item in SurveyAnswerExportFormatOptions"
            :key="item.value"
            :value="item.value"
            class="[&_.el-radio-button\_\_inner]:!px-10px"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
        <div
          v-if="isSpss"
          class="w-full text-12px text-[var(--el-text-color-secondary)] leading-20px"
        >
          导出 CSV 数据与 .sps 语法脚本压缩包，SPSS 中打开运行即可自动加载变量与选项标签
        </div>
      </ElFormItem>
      <ElFormItem label="导出范围" prop="selectedOnly">
        <ElRadioGroup v-model="formData.selectedOnly">
          <ElRadio
            v-for="item in rangeOptions"
            :key="item.label"
            :value="item.value"
            :disabled="item.disabled"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>

      <template v-if="!attachmentOnly">
        <ElFormItem v-if="!isSpss" label="选项输出方式" prop="exportScore">
          <template #label>
            <Tooltip
              title="选项输出方式"
              message="分值取自测评计分设置，未设置分值的选项自动回退为文案"
            />
          </template>
          <ElRadioGroup v-model="formData.exportScore">
            <ElRadio v-for="item in SCORE_OPTIONS" :key="item.label" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="!isSpss" label="多选题展开" prop="expandMultiple">
          <ElCheckbox v-model="formData.expandMultiple">
            多选题按选项拆列（0/1 或分值）
          </ElCheckbox>
        </ElFormItem>
        <ElFormItem label="自定义导出列" prop="columns">
          <div class="w-full">
            <ElButton link type="primary" @click="formData.columns = [...columnKeys]">
              全选
            </ElButton>
            <ElButton link type="primary" @click="formData.columns = []">清空</ElButton>
            <ElButton link type="primary" @click="handleSyncColumns">同步当前表格列</ElButton>
            <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
              已选 {{ formData.columns.length }} / {{ columnKeys.length }} 列
            </span>
          </div>
          <ElCheckboxGroup
            v-model="formData.columns"
            class="max-h-260px w-full overflow-y-auto border border-[var(--el-border-color-lighter)] rounded-4px border-solid px-12px py-8px"
          >
            <div v-for="group in columnGroups" :key="group.label">
              <div class="text-12px text-[var(--el-text-color-secondary)] leading-28px">
                {{ group.label }}
              </div>
              <div class="grid grid-cols-3 gap-x-12px">
                <ElCheckbox
                  v-for="item in group.columns"
                  :key="item.key"
                  :value="item.key"
                  :title="item.label"
                  class="!mr-0 min-w-0 [&_.el-checkbox\_\_label]:truncate"
                >
                  {{ item.label }}
                </ElCheckbox>
              </div>
            </div>
          </ElCheckboxGroup>
        </ElFormItem>
      </template>

      <ElFormItem v-if="hasAttachment" label="附件命名模板" prop="attachmentNameTemplate">
        <template #label>
          <Tooltip
            title="附件命名模板"
            message="可用 / 划分目录，扩展名自动补全，重名时追加序号；匿名问卷不输出答卷编号、提交人与原文件名"
          />
        </template>
        <ElInput
          v-model="formData.attachmentNameTemplate"
          clearable
          :maxlength="MAX_TEMPLATE_LENGTH"
          placeholder="留空使用默认命名"
        />
        <div class="mt-8px flex flex-wrap gap-8px">
          <ElTag
            v-for="item in TEMPLATE_VARIABLES"
            :key="item.value"
            class="cursor-pointer"
            @click="handleInsertVariable(item.value)"
          >
            {{ item.value }} {{ item.label }}
          </ElTag>
        </div>
        <div class="w-full break-all text-12px text-[var(--el-text-color-secondary)]">
          附件示例：{{ attachmentExample }}
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">导出</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
