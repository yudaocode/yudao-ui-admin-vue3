<!--
 * Excel 报表的查看设置（上游跟进 UP-F01、UP-F03、UP-F04）：查询参数的中文标签、控件类型、字典或固定选项、默认值，
 * 导出与打印的 A4 纸张方向，查看器隐藏行号列标、空白区域。确定后只改设计器里的设置，随“保存”写入报表。
 !-->
<script lang="ts" setup>
import type { DictTypeSimpleRespVO } from '@/api/system/dict/type'
import type { AjDataSetCodeRespVO } from '@/api/report/ajreport/data-set'
import type { AjExcelParamConfig, AjExcelViewConfig } from '../../components/view-config'

import { getSimpleDictTypeList } from '@/api/system/dict/type'
import { AJ_EXCEL_PARAM_TYPE } from '@/utils/constants'
import { buildStatusOptions } from '@/utils/format'
import { AJ_EXCEL_PAGE_ORIENTATION, AJ_EXCEL_PAGE_SIZES } from '@/views/report/ajreport/utils'

defineOptions({ name: 'AjExcelViewConfigDialog' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    config: AjExcelViewConfig // 当前查看设置
    dataSets: AjDataSetCodeRespVO[] // 可编辑参数的数据集（不含不可选的）
    sheets?: { id: string; name: string; hidden?: boolean }[] // 工作簿里的工作表，展示分页选择用（隐藏的不列出）
  }>(),
  { sheets: () => [] }
)
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [config: AjExcelViewConfig]
}>()

/** 表格的一行：一个数据集参数的设置 */
interface ParamRow {
  setCode: string
  name: string
  sampleValue: string
  label: string
  type: string
  multiple: boolean
  dictType: string
  optionsText: string
  defaultValue: string
}

const pageOrientation = ref('') // 空串为不设置
const hideHeaders = ref(false)
const hideBlank = ref(false)
const paginationEnabled = ref(false)
const paginationSheetId = ref<string | undefined>(undefined) // 为空时是第一个可见的工作表
const paginationHeaderRows = ref(1)
const paginationPageSize = ref<number>(AJ_EXCEL_PAGE_SIZES[0])
const rows = ref<ParamRow[]>([])
const dictTypes = ref<DictTypeSimpleRespVO[]>([])

/**
 * 展示分页可选的工作表：去掉已隐藏的。查看器只分页可见的工作表，选了隐藏的会落到第一个可见的工作表上，
 * 见 sheetPagination#resolvePagedSheetId
 */
const visibleSheets = computed(() => props.sheets.filter((sheet) => !sheet.hidden))

/** 打开时按当前设置与数据集参数重建表单；显示名称没有设置时用参数描述 */
function reset() {
  const config = props.config
  pageOrientation.value = config.pageOrientation ?? ''
  hideHeaders.value = !!config.hideHeaders
  hideBlank.value = !!config.hideBlank
  paginationEnabled.value = !!config.pagination?.enabled
  // 选过的工作表已被删除或隐藏时回到「第一个可见的工作表」，同查看器的实际分页；拿不到工作表列表时原样保留
  const sheetId = config.pagination?.sheetId
  paginationSheetId.value =
    sheetId && (!props.sheets.length || visibleSheets.value.some((sheet) => sheet.id === sheetId))
      ? sheetId
      : undefined
  paginationHeaderRows.value = config.pagination?.headerRows ?? 1
  paginationPageSize.value = config.pagination?.pageSize ?? AJ_EXCEL_PAGE_SIZES[0]
  rows.value = props.dataSets.flatMap((dataSet) =>
    (dataSet.dataSetParams ?? []).map((param) => {
      const item = config.params?.[dataSet.code]?.[param.name] ?? {}
      return {
        setCode: dataSet.code,
        name: param.name,
        sampleValue: param.sampleValue == null ? '' : String(param.sampleValue),
        label: item.label ?? param.description ?? '',
        type: item.type ?? AJ_EXCEL_PARAM_TYPE.TEXT,
        multiple: !!item.multiple,
        dictType: item.dictType ?? '',
        optionsText: (item.options ?? [])
          .map((option) => option.value + '=' + option.label)
          .join('\n'),
        defaultValue: item.defaultValue ?? ''
      }
    })
  )
  if (!dictTypes.value.length) {
    // 字典类型只用于选择；读不到时仍可用固定选项
    getSimpleDictTypeList()
      .then((list) => (dictTypes.value = list ?? []))
      .catch(() => {})
  }
}

/** 每次打开都按当前设置重建表单。不用 el-dialog 的 open 事件：组件按需加载，首次挂载时已是打开状态，不会触发 open */
watch(
  () => props.modelValue,
  (visible) => visible && reset(),
  { immediate: true }
)

const dictTypeOptions = computed(() => buildStatusOptions(dictTypes.value))

/** 固定选项文本转成选项：每行「值=显示名」，没有等号时显示名同值 */
function parseOptions(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line)
    .map((line) => {
      const index = line.indexOf('=')
      const value = index < 0 ? line : line.slice(0, index).trim()
      return {
        value,
        label: index < 0 ? line : line.slice(index + 1).trim() || value
      }
    })
}

/** 确定：只写入与默认不同的字段；不可选数据集的参数设置原样保留 */
function confirm() {
  const params: Record<string, Record<string, AjExcelParamConfig>> = {}
  const editableCodes = new Set(props.dataSets.map((dataSet) => dataSet.code))
  for (const [setCode, group] of Object.entries(props.config.params ?? {})) {
    if (!editableCodes.has(setCode)) {
      params[setCode] = group
    }
  }
  for (const row of rows.value) {
    const item: AjExcelParamConfig = {}
    if (row.label.trim()) {
      item.label = row.label.trim()
    }
    if (row.type !== AJ_EXCEL_PARAM_TYPE.TEXT) {
      item.type = row.type
    }
    if (row.type === AJ_EXCEL_PARAM_TYPE.SELECT) {
      if (row.multiple) {
        item.multiple = true
      }
      if (row.dictType) {
        item.dictType = row.dictType
      } else {
        item.options = parseOptions(row.optionsText)
      }
    }
    if (row.defaultValue.trim()) {
      item.defaultValue = row.defaultValue.trim()
    }
    if (Object.keys(item).length) {
      ;(params[row.setCode] ??= {})[row.name] = item
    }
  }
  const config: AjExcelViewConfig = {}
  if (Object.keys(params).length) {
    config.params = params
  }
  if (pageOrientation.value) {
    config.pageOrientation = pageOrientation.value
  }
  if (hideHeaders.value) {
    config.hideHeaders = true
  }
  if (hideBlank.value) {
    config.hideBlank = true
  }
  if (paginationEnabled.value) {
    config.pagination = {
      enabled: true,
      headerRows: paginationHeaderRows.value ?? 0,
      pageSize: paginationPageSize.value
    }
    if (paginationSheetId.value) {
      config.pagination.sheetId = paginationSheetId.value
    }
  }
  emit('confirm', config)
  emit('update:modelValue', false)
}
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    title="查看设置"
    width="980px"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElForm label-width="110px">
      <ElFormItem label="纸张方向">
        <ElRadioGroup v-model="pageOrientation">
          <ElRadio value="">不设置</ElRadio>
          <ElRadio :value="AJ_EXCEL_PAGE_ORIENTATION.PORTRAIT">A4 纵向</ElRadio>
          <ElRadio :value="AJ_EXCEL_PAGE_ORIENTATION.LANDSCAPE">A4 横向</ElRadio>
        </ElRadioGroup>
        <div class="w-full text-12px text-[#909399]">
          用于导出 Excel 的页面设置、导出 PDF 与打印；选择后宽度缩放为一页，超出的行分页
        </div>
      </ElFormItem>
      <ElFormItem label="查看器">
        <ElCheckbox v-model="hideHeaders">隐藏行号、列标</ElCheckbox>
        <ElCheckbox v-model="hideBlank">隐藏内容以外的空白行列</ElCheckbox>
      </ElFormItem>
      <!-- 展示分页（上游跟进 AF.23）：查看器把一个工作表按行切页显示，表头行每页重复；导出、打印仍是完整工作簿 -->
      <ElFormItem label="展示分页">
        <ElCheckbox v-model="paginationEnabled">查看器分页显示</ElCheckbox>
        <template v-if="paginationEnabled">
          <span class="ml-16px mr-8px">工作表</span>
          <ElSelect
            v-model="paginationSheetId"
            class="!w-160px"
            placeholder="第一个可见的工作表"
            clearable
          >
            <ElOption
              v-for="sheet in visibleSheets"
              :key="sheet.id"
              :label="sheet.name"
              :value="sheet.id"
            />
          </ElSelect>
          <span class="ml-16px mr-8px">表头行数</span>
          <ElInputNumber
            v-model="paginationHeaderRows"
            class="!w-100px"
            :min="0"
            :max="100"
            controls-position="right"
          />
          <span class="ml-16px mr-8px">每页行数</span>
          <ElSelect v-model="paginationPageSize" class="!w-100px">
            <ElOption v-for="size in AJ_EXCEL_PAGE_SIZES" :key="size" :label="size" :value="size" />
          </ElSelect>
        </template>
        <div class="w-full text-12px text-[#909399]">
          只影响查看器：表头行（从第 1 行起）每页重复显示，其后的行按行数切页，最后一页含表尾；
          其他工作表不分页、仍可切换查看；导出、打印仍是完整工作簿
        </div>
      </ElFormItem>
    </ElForm>
    <ElTable :data="rows" max-height="50vh" empty-text="已加入的数据集没有查询参数">
      <ElTableColumn label="数据集" prop="setCode" width="120" show-overflow-tooltip />
      <ElTableColumn label="参数" prop="name" width="100" show-overflow-tooltip />
      <ElTableColumn label="显示名称" width="130">
        <template #default="{ row }">
          <ElInput v-model="row.label" :placeholder="row.name" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="控件" width="130">
        <template #default="{ row }">
          <ElSelect v-model="row.type">
            <ElOption label="文本" :value="AJ_EXCEL_PARAM_TYPE.TEXT" />
            <ElOption label="数字" :value="AJ_EXCEL_PARAM_TYPE.NUMBER" />
            <ElOption label="日期" :value="AJ_EXCEL_PARAM_TYPE.DATE" />
            <ElOption label="日期时间" :value="AJ_EXCEL_PARAM_TYPE.DATETIME" />
            <ElOption label="下拉" :value="AJ_EXCEL_PARAM_TYPE.SELECT" />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="下拉选项" min-width="240">
        <template #default="{ row }">
          <template v-if="row.type === AJ_EXCEL_PARAM_TYPE.SELECT">
            <ElCheckbox v-model="row.multiple">多选</ElCheckbox>
            <ElSelect
              v-model="row.dictType"
              class="!w-full"
              placeholder="字典类型（不选则用固定选项）"
              clearable
              filterable
            >
              <ElOption
                v-for="dictType in dictTypeOptions"
                :key="dictType.type"
                :label="dictType.name + '（' + dictType.type + '）'"
                :value="dictType.type"
                :disabled="dictType.disabled"
              />
            </ElSelect>
            <ElInput
              v-if="!row.dictType"
              v-model="row.optionsText"
              class="mt-4px"
              type="textarea"
              :rows="2"
              placeholder="固定选项，每行一个：值=显示名"
            />
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="默认值" width="140">
        <template #default="{ row }">
          <ElInput v-model="row.defaultValue" :placeholder="row.sampleValue" />
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-8px text-12px text-[#909399]">
      默认值不填时用数据集参数的示例值；多选的默认值用英文逗号分隔。确定后点击工具栏的“保存”生效
    </div>
    <template #footer>
      <ElButton @click="emit('update:modelValue', false)">取 消</ElButton>
      <ElButton type="primary" @click="confirm">确 定</ElButton>
    </template>
  </ElDialog>
</template>
