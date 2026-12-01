<!-- 打印模板设计器（隐藏路由 /report/aj/print/designer?id=）：Element Plus 外壳与属性面板，HiPrint 画布在宿主 iframe 里 -->
<template>
  <div class="aj-print-designer">
    <div class="aj-print-designer__toolbar">
      <div class="aj-print-designer__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ template ? `${template.name}（${template.code}）` : '打印模板设计器' }}</span>
        <el-tag v-if="template" size="small" class="ml-8px" type="info">版本 {{ version }}</el-tag>
        <el-tag v-if="dirty" size="small" class="ml-6px" type="warning">未保存</el-tag>
      </div>
      <div class="flex items-center gap-6px">
        <el-button-group>
          <el-button :disabled="!ready || !history.canUndo" title="撤销" @click="handleUndo">
            <Icon icon="ep:refresh-left" />
          </el-button>
          <el-button :disabled="!ready || !history.canRedo" title="重做" @click="handleRedo">
            <Icon icon="ep:refresh-right" />
          </el-button>
        </el-button-group>
        <el-select v-model="zoom" :disabled="!ready" class="!w-100px" @change="handleZoom">
          <el-option v-for="item in ZOOMS" :key="item" :label="`${item * 100}%`" :value="item" />
        </el-select>
        <el-button :disabled="!ready" @click="fileRef?.click()">
          <Icon icon="ep:upload" class="mr-5px" /> 导入 JSON
        </el-button>
        <input
          ref="fileRef"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="handleImport"
        />
        <el-button :disabled="!ready" @click="handleExport">
          <Icon icon="ep:download" class="mr-5px" /> 导出 JSON
        </el-button>
        <el-button :disabled="!template" @click="openPreview">
          <Icon icon="ep:view" class="mr-5px" /> 预览（已保存版本）
        </el-button>
        <el-button type="primary" :disabled="!ready" :loading="saving" @click="handleSave">
          <Icon icon="ep:check" class="mr-5px" /> 保存
        </el-button>
      </div>
    </div>
    <el-alert
      v-if="errorMessage"
      type="error"
      :title="errorMessage"
      :closable="false"
      show-icon
      class="!rounded-0"
    />
    <el-alert
      v-if="droppedKeys.length"
      type="warning"
      :title="`以下属性不在允许清单里，未交给引擎，保存后不再保留：${droppedKeys.slice(0, 6).join('，')}${droppedKeys.length > 6 ? ` 等 ${droppedKeys.length} 项` : ''}`"
      show-icon
      class="!rounded-0"
    />
    <div class="aj-print-designer__body">
      <div class="aj-print-designer__palette">
        <div class="palette-title">元素（拖入画布或点击添加）</div>
        <div class="palette-grid">
          <div
            v-for="item in DESIGN_ELEMENT_TYPES"
            :key="item.type"
            class="palette-item"
            :class="{ 'is-disabled': !ready }"
            draggable="true"
            :data-type="item.type"
            @dragstart="(event) => handleDragStart(event, { type: item.type })"
            @click="handleAdd(item.type)"
          >
            <Icon :icon="item.icon" :size="18" />
            <span>{{ item.title }}</span>
          </div>
        </div>
        <div class="palette-title">
          字段（拖入画布生成绑定的文本）
          <el-button link type="primary" class="ml-4px" @click="openSampleDialog">编辑样例 JSON</el-button>
        </div>
        <el-collapse v-model="fieldGroupsOpen">
          <el-collapse-item
            v-for="group in fieldGroups"
            :key="group.key"
            :name="group.key"
            :title="group.label"
          >
            <div v-if="!group.fields.length" class="palette-empty">{{ group.empty }}</div>
            <div
              v-for="field in group.fields"
              :key="field.value"
              class="palette-field"
              draggable="true"
              @dragstart="(event) => handleDragStart(event, fieldPayload(field))"
              @click="handleFieldAdd(field)"
            >
              <span class="truncate">{{ field.label }}</span>
              <span class="palette-field__code truncate">{{ field.value }}</span>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>
      <div ref="canvasRef" v-loading="loading" class="aj-print-designer__canvas"></div>
      <div class="aj-print-designer__property">
        <PropertyPanel
          v-if="ready"
          :selection="selection"
          :panel-options="panelOptions"
          :field-options="fieldOptions"
          :column-field-options="columnFieldOptions"
          @option="handleOption"
          @geometry="handleGeometry"
          @columns="handleColumns"
          @panel="handlePanel"
          @delete="handleDelete"
        />
      </div>
    </div>
    <Dialog v-model="sampleDialogVisible" title="样例 JSON" width="640px">
      <div class="aj-print-designer__sample-tip">
        对象为单份，对象数组为批量；嵌套对象按「a.b」绑定，数组字段作为表格（明细）。样例只用于列出字段，不保存、不发后端。
      </div>
      <el-input v-model="sampleDraft" type="textarea" :rows="16" />
      <template #footer>
        <el-button @click="sampleDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="applySample">应 用</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script lang="ts" setup>
import * as PrintApi from '@/api/report/ajreport/print'
import { checkPermi } from '@/utils/permission'
import PropertyPanel from './PropertyPanel.vue'
import {
  DESIGN_ELEMENT_TYPES,
  PrintDesigner,
  type DesignElementType,
  type DesignSelection
} from './designerEngine'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { validatePrintContent } from '../runtime/templateSafety'
import { downloadPrintFile, parsePrintFile } from '../runtime/templateFile'
import {
  collectPrintSampleFields,
  parsePrintSample,
  type PrintSampleData
} from '../runtime/printSample'

/**
 * 打印模板设计器：需要模板设计权限（隐藏路由不挂权限，进入后先用宿主的 checkPermi 校验，没有权限不取详情、不加载画布）。
 * 取到模板后才创建宿主 iframe、加载运行时（部署配置，未配置时拒绝加载）。
 * 导入 JSON 只在浏览器解析并替换画布，点「保存」才入库；保存带版本号，冲突时提示刷新
 */
defineOptions({ name: 'ReportAjPrintDesigner' })

const DESIGN_PERMISSION = 'report:aj:print:design'

const route = useRoute()
const router = useRouter()
const message = useMessage()

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5]

const template = ref<PrintApi.AjPrintVO>()
const version = ref(0)
const loading = ref(false)
const ready = ref(false)
const saving = ref(false)
const dirty = ref(false)
const errorMessage = ref('')
const droppedKeys = ref<string[]>([])
const selection = ref<DesignSelection | null>(null)
const panelOptions = ref<Record<string, any>>({})
const history = ref({ canUndo: false, canRedo: false })
const zoom = ref(1)
const canvasRef = ref<HTMLElement>()
const fileRef = ref<HTMLInputElement>()
let designer: PrintDesigner | null = null

// ========== 字段 ==========

interface FieldGroup {
  key: string
  label: string
  empty: string
  fields: { label: string; value: string }[]
}
/** 样例数据：只在本页内存，用来列出可绑定字段；不保存、不发后端 */
const sample = ref<PrintSampleData>({})
const sampleFields = computed(() => collectPrintSampleFields(sample.value))
const sampleDialogVisible = ref(false)
const sampleDraft = ref('{}')
const fieldGroupsOpen = ref<string[]>(['sample'])

/** 打开样例弹窗 */
const openSampleDialog = () => {
  sampleDraft.value = JSON.stringify(sample.value, null, 2)
  sampleDialogVisible.value = true
}

/** 应用样例 */
const applySample = () => {
  try {
    sample.value = parsePrintSample(sampleDraft.value)
    sampleDialogVisible.value = false
  } catch (error: any) {
    // 不合法时提示原因，保留原来的字段
    message.error(error?.message || String(error))
  }
}

/** 字段分组：明细数组（表格）在前，其余字段按 a.b 路径 */
const fieldGroups = computed<FieldGroup[]>(() => [
  {
    key: 'sample',
    label: '样例数据',
    empty: '样例里没有可绑定的字段，点「编辑样例 JSON」',
    fields: [
      ...Object.entries(sampleFields.value.tables).map(([path]) => ({
        label: `${path}（表格：全部行）`,
        value: path
      })),
      ...sampleFields.value.fields
    ]
  }
])

/** 属性面板的字段下拉 */
const fieldOptions = computed(() =>
  fieldGroups.value.flatMap((group) => group.fields.map((field) => ({ ...field, label: `${field.label} · ${field.value}` })))
)

/** 表格列字段：选中表格绑定的样例明细数组的行内字段 */
const columnFieldOptions = computed(() => {
  const path = selection.value?.options.field
  return (sampleFields.value.tables[path] || []).map((field) => ({ label: field, value: field }))
})

/** 字段转画布元素 */
const fieldPayload = (field: { label: string; value: string }) => {
  // 情况一：明细数组，生成表格，最多带 6 列
  const setFields = sampleFields.value.tables[field.value]
  if (setFields) {
    const names = setFields.slice(0, 6)
    return {
      type: 'table' as DesignElementType,
      options: {
        field: field.value,
        width: 400,
        // 没有字段样例时给一列未绑定字段的占位列（不写 field 键）
        columns: [
          names.length
            ? names.map((name) => ({ title: name, field: name, width: Math.floor(400 / names.length) }))
            : [{ title: '列 1', width: 400 }]
        ]
      }
    }
  }
  // 情况二：其余字段，生成绑定字段的文本
  const title = field.label.split('（')[0]
  return { type: 'text' as DesignElementType, options: { title, field: field.value, width: 160 } }
}

/** 点击字段与拖入画布使用同一份元素类型与属性 */
const handleFieldAdd = (field: { label: string; value: string }) => {
  const payload = fieldPayload(field)
  handleAdd(payload.type, payload.options)
}

// ========== 画布 ==========

/** 同步面板属性与撤销、重做状态 */
const refreshState = () => {
  if (!designer) return
  panelOptions.value = designer.getPanelOptions()
  history.value = designer.historyState()
}

/** 编辑序号：画布每次变化加一；保存成功时只有序号未变（保存期间没有新修改）才清除未保存标记 */
let editSeq = 0

/** 标记未保存 */
const markDirty = () => {
  editSeq++
  dirty.value = true
}

/** 画布变化 */
const handleChange = () => {
  markDirty()
  refreshState()
}

/** 加载模板 */
const loadTemplate = async () => {
  // 校验设计权限：没有权限不取详情、不加载画布
  if (!checkPermi([DESIGN_PERMISSION])) {
    errorMessage.value = '没有打印模板设计权限，不能打开设计器'
    return
  }
  const id = Number(route.query.id)
  if (!id) {
    errorMessage.value = '缺少模板编号'
    return
  }
  // 读取模板
  loading.value = true
  try {
    const result = await PrintApi.getPrint(id)
    if (!result) {
      errorMessage.value = '打印模板不存在'
      return
    }
    template.value = result
    version.value = result.version ?? 0
    // 校验内容后再创建画布
    const content = validatePrintContent(JSON.parse(result.content || '{}'))
    const runtime = getConfiguredHiprintRuntime()
    designer = new PrintDesigner(canvasRef.value!, runtime, {
      onSelect: (value) => {
        selection.value = value
        refreshState()
      },
      onChange: handleChange
    })
    await designer.mount(content)
    droppedKeys.value = [...designer.droppedKeys]
    ready.value = true
    refreshState()
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
  } finally {
    loading.value = false
  }
}

/** 属性面板的修改转交画布 */
const handleOption = (key: string, value: any) => designer?.setOption(key, value)
const handleGeometry = (patch: { left?: number; top?: number; width?: number; height?: number }) =>
  designer?.setGeometry(patch)
const handleColumns = (columns: any[][]) => designer?.setColumns(columns)
const handlePanel = (patch: Record<string, any>) => designer?.setPanelOptions(patch)
const handleDelete = () => designer?.deleteSelected()

/** 添加元素 */
const handleAdd = (type: DesignElementType, options?: Record<string, any>) => {
  if (!ready.value) return
  designer?.addElement(type, options)
}

/** 拖拽开始：写入元素类型与属性，由画布 drop 时读取 */
const handleDragStart = (event: DragEvent, payload: { type: string; options?: Record<string, any> }) => {
  event.dataTransfer?.setData('application/x-aj-print-element', JSON.stringify(payload))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}

/** 撤销、重做与缩放 */
const handleUndo = () => designer?.undo()
const handleRedo = () => designer?.redo()
const handleZoom = (value: number) => designer?.zoom(value)

// ========== 导入导出、保存 ==========

/** 导出模板 */
const handleExport = () => {
  if (!designer || !template.value) return
  try {
    downloadPrintFile(designer.getContent(), {
      code: template.value.code,
      name: template.value.name
    })
  } catch (error: any) {
    message.error(error?.message || String(error))
  }
}

/** 导入模板 */
const handleImport = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !designer) return
  // 浏览器内解析与结构检查，只替换画布；点「保存」才入库
  try {
    const parsed = await parsePrintFile(file)
    const dropped = designer.replace(parsed.content)
    droppedKeys.value = dropped
    parsed.warnings.forEach((item) => message.warning(item))
    markDirty()
    selection.value = null
    refreshState()
    message.success('已导入到画布，点「保存」才会入库')
  } catch (error: any) {
    message.error(`导入失败：${error?.message || String(error)}`)
  }
}

/** 保存模板 */
const handleSave = async () => {
  // 保存中不再进入：按钮 loading 与 Ctrl+S 共用
  if (saving.value || !ready.value || !designer || !template.value) return
  // 取开始保存时的画布快照
  let content
  try {
    content = designer.getContent()
  } catch (error: any) {
    message.error(`模板内容不合法：${error?.message || String(error)}`)
    return
  }
  const savedSeq = editSeq
  saving.value = true
  try {
    const current = template.value
    version.value = await PrintApi.updatePrint({
      id: current.id,
      code: current.code,
      name: current.name,
      content: JSON.stringify(content),
      remark: current.remark,
      version: version.value
    })
    droppedKeys.value = []
    // 保存期间没有新修改，才清除未保存标记
    if (editSeq === savedSeq) {
      dirty.value = false
      message.success('保存成功')
    } else {
      message.warning('已保存开始保存时的内容；保存期间的修改尚未保存')
    }
  } finally {
    saving.value = false
  }
}

/** 预览已保存版本 */
const openPreview = () => {
  if (!template.value) return
  if (dirty.value) message.warning('预览的是已保存的版本，当前修改尚未保存')
  const target = router.resolve({ path: '/report/aj/print/preview', query: { id: template.value.id } })
  window.open(target.href, '_blank')
}

/** 快捷键 Ctrl / Cmd + S 保存 */
const handleKeydown = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    handleSave()
  }
}

/** 有未保存修改时，关闭或刷新页面前提示 */
const handleBeforeUnload = (event: BeforeUnloadEvent) => {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

/** 初始化 */
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('beforeunload', handleBeforeUnload)
  loadTemplate()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  designer?.destroy()
  designer = null
})
</script>

<style lang="scss" scoped>
// 整页三栏：左侧元素与字段、中间画布、右侧属性面板，各自滚动
.aj-print-designer {
  display: flex;
  height: 100vh;
  flex-direction: column;
  background: var(--el-bg-color-page);

  &__toolbar {
    display: flex;
    height: 52px;
    padding: 0 12px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-light);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    display: flex;
    min-width: 0;
    font-size: 15px;
    font-weight: 600;
    align-items: center;
  }

  &__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  &__palette {
    width: 230px;
    padding: 8px 12px;
    overflow: auto;
    background: var(--el-bg-color);
    border-right: 1px solid var(--el-border-color-light);
  }

  &__canvas {
    min-width: 0;
    flex: 1;
  }

  &__property {
    width: 320px;
    overflow: auto;
    background: var(--el-bg-color);
    border-left: 1px solid var(--el-border-color-light);
  }

  &__sample-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.palette-title {
  margin: 10px 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.palette-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

// 拖拽元素与字段行：带悬停、禁用状态
.palette-item {
  display: flex;
  padding: 6px 8px;
  font-size: 13px;
  cursor: grab;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  align-items: center;
  gap: 6px;

  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary);
  }

  &.is-disabled {
    pointer-events: none;
    opacity: 0.5;
  }
}

.palette-field {
  display: flex;
  padding: 3px 4px;
  font-size: 12px;
  cursor: grab;
  border-radius: 3px;
  justify-content: space-between;
  gap: 6px;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &__code {
    max-width: 50%;
    color: var(--el-text-color-secondary);
  }
}

.palette-empty {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
</style>
