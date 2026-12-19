<!-- 设计器属性面板：Element Plus 实现，按选中元素实际支持、且在允许清单里的属性逐项生成；未选中元素时编辑纸张与面板 -->
<script lang="ts" setup>
import type { DesignSelection } from '../designer-engine'

import { PRINT_OPTION_CATALOG } from '../option-catalog'
import OptionEditor from './option-editor.vue'
import DraftInput from './draft-input.vue'
import TableColumnsEditor from './table-columns-editor.vue'
import { PRINT_PAPER_PRESETS } from '../../runtime/starter-templates'
import { isSafeImageSrc, isSafePaperNumberFormat } from '../../runtime/template-safety'

defineOptions({ name: 'PrintPropertyPanel' })

const props = defineProps<{
  selection: DesignSelection | null
  panelOptions: Record<string, any>
  fieldOptions: { label: string; value: string }[]
  columnFieldOptions: { label: string; value: string }[]
}>()

const emit = defineEmits<{
  option: [key: string, value: any]
  geometry: [patch: Record<string, number>]
  columns: [columns: any[][]]
  panel: [patch: Record<string, any>]
  delete: []
}>()

const message = useMessage()
const catalog = PRINT_OPTION_CATALOG

const GEOMETRY_KEYS = ['left', 'top', 'width', 'height'] as const
const GEOMETRY_LABELS: Record<string, string> = { left: '左', top: '上', width: '宽', height: '高' }

const GROUP_DEFINITIONS: { title: string; keys: string[] }[] = [
  {
    title: '内容',
    keys: ['title', 'testData', 'textType', 'dataType', 'format', 'hideTitle', 'upperCase']
  },
  {
    title: '文字',
    keys: [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'color',
      'letterSpacing',
      'lineHeight',
      'textAlign',
      'textContentVerticalAlign',
      'textContentWrap',
      'textDecoration',
      'longTextIndent',
      'leftSpaceRemoved'
    ]
  },
  {
    title: '边框与背景',
    keys: [
      'backgroundColor',
      'borderColor',
      'borderWidth',
      'borderStyle',
      'borderRadius',
      'borderLeft',
      'borderTop',
      'borderRight',
      'borderBottom',
      'contentPaddingLeft',
      'contentPaddingTop',
      'contentPaddingRight',
      'contentPaddingBottom',
      'paddingLeft',
      'paddingRight'
    ]
  },
  {
    title: '条码与二维码',
    keys: [
      'barcodeMode',
      'barcodeType',
      'barColor',
      'barWidth',
      'barAutoWidth',
      'barTextMode',
      'qrcodeType',
      'qrCodeLevel'
    ]
  },
  { title: '图片', keys: ['fit'] },
  {
    title: '表格',
    keys: [
      'tableBorder',
      'tableHeaderBorder',
      'tableHeaderCellBorder',
      'tableHeaderRowHeight',
      'tableHeaderBackground',
      'tableHeaderFontSize',
      'tableHeaderFontWeight',
      'tableHeaderRepeat',
      'tableFooterRepeat',
      'tableBodyRowHeight',
      'tableBodyRowBorder',
      'tableBodyCellBorder',
      'tableFooterBorder',
      'tableFooterCellBorder',
      'maxRows',
      'autoCompletion',
      'gridColumns',
      'gridColumnsGutter',
      'gridColumnsDirection',
      'groupFields',
      'groupSequenceContinue',
      'rowsColumnsMergeClean',
      'align',
      'vAlign',
      'halign'
    ]
  },
  {
    title: '分页与显示',
    keys: [
      'pageBreak',
      'showInPage',
      'unShowInPage',
      'fixed',
      'axis',
      'lHeight',
      'transform',
      'zIndex'
    ]
  }
] // 元素属性分组：未列出的允许属性归到“其他”

const SPECIAL_KEYS = new Set(['field', 'src', 'columns', 'left', 'top', 'width', 'height'])

/** 选中元素是否支持该属性 */
function has(key: string) {
  return !!props.selection?.optionNames.includes(key)
}

/** 选中元素的属性分组：只列元素支持、且在允许清单里的属性；位置、字段等单独编辑的属性不重复列出 */
const groups = computed(() => {
  if (!props.selection) {
    return []
  }
  const available = props.selection.optionNames.filter(
    (key) => !SPECIAL_KEYS.has(key) && catalog[key]
  )
  const used = new Set<string>()
  const result = GROUP_DEFINITIONS.map((group) => {
    const keys = group.keys.filter((key) => available.includes(key))
    keys.forEach((key) => used.add(key))
    return { title: group.title, keys }
  })
  const others = available.filter((key) => !used.has(key))
  if (others.length) {
    result.push({ title: '其他', keys: others })
  }
  return result.filter((group) => group.keys.length)
})

/** 修改元素属性 */
function emitOption(key: string, value: any) {
  return emit('option', key, value)
}

/** 修改图片地址：不安全的地址提示并忽略 */
function handleImageSrc(value: string) {
  if (!isSafeImageSrc(value)) {
    message.warning('图片地址只允许本站路径、http(s) 或栅格图片 data URL')
    return
  }
  emitOption('src', value)
}

// ========== 纸张与面板 ==========

const PANEL_OPTION_KEYS = [
  'paperNumberDisabled',
  'paperNumberContinue',
  'orient',
  'fontFamily',
  'leftOffset',
  'topOffset',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter',
  'panelPaperRule',
  'panelPageRule'
].filter((key) => catalog[key])

const paperPresetKey = computed(
  () =>
    PRINT_PAPER_PRESETS.find(
      (item) => item.width === props.panelOptions.width && item.height === props.panelOptions.height
    )?.key
) // 当前宽高对应的常用纸张；不匹配时为空，显示「自定义」

/** 选择常用纸张：写回宽高 */
function handlePaperPreset(key: string) {
  const preset = PRINT_PAPER_PRESETS.find((item) => item.key === key)
  if (preset) {
    emit('panel', { width: preset.width, height: preset.height })
  }
}

/** 修改页码格式：只允许文字与页码占位符，清空时回到默认格式 */
function handlePaperNumberFormat(value: string) {
  if (value && !isSafePaperNumberFormat(value)) {
    message.warning('页码格式只允许文字与 ${paperNo}、${paperCount} 占位符')
    return
  }
  emit('panel', { paperNumberFormat: value || undefined })
}

const watermark = computed<Record<string, any>>(() => props.panelOptions.watermarkOptions || {})
/** 修改水印：去掉未设置的项；没有水印文字时整体移除水印 */
function setWatermark(patch: Record<string, any>) {
  const next = { ...watermark.value, ...patch }
  Object.keys(next).forEach((key) => next[key] === undefined && delete next[key])
  emit('panel', { watermarkOptions: next.content ? next : undefined })
}

const layout = computed<Record<string, any>>(() => props.panelOptions.panelLayoutOptions || {})
/** 修改面板排列：与已有排列项合并 */
function setLayout(patch: Record<string, any>) {
  emit('panel', { panelLayoutOptions: { ...layout.value, ...patch } })
}
</script>

<template>
  <div class="aj-print-property-panel">
    <template v-if="selection">
      <div class="panel-header">
        <span>{{ selection.title }}（{{ selection.type }}）</span>
        <el-button link type="danger" @click="emit('delete')">
          <Icon icon="ep:delete" class="mr-4px" /> 删除
        </el-button>
      </div>
      <el-form label-position="top" size="small" @submit.prevent>
        <div class="panel-group-title">位置与尺寸（pt）</div>
        <div class="grid-2">
          <el-form-item v-for="key in GEOMETRY_KEYS" :key="key" :label="GEOMETRY_LABELS[key]">
            <el-input-number
              :model-value="selection.options[key]"
              :min="0"
              :precision="1"
              :step="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('geometry', { [key]: value ?? 0 })"
            />
          </el-form-item>
        </div>
        <el-form-item v-if="has('field')" label="字段（a.b 路径，表格填明细数组路径）">
          <el-select
            :model-value="selection.options.field || ''"
            filterable
            allow-create
            clearable
            default-first-option
            placeholder="选择或输入字段"
            class="!w-full"
            @change="(value) => emitOption('field', value)"
          >
            <el-option
              v-for="item in fieldOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="has('src')" label="图片地址（本站路径、http(s) 或栅格图片 data URL）">
          <DraftInput
            :value="selection.options.src"
            clearable
            @change="(value) => handleImageSrc(value)"
          />
        </el-form-item>
        <template v-for="group in groups" :key="group.title">
          <div class="panel-group-title">{{ group.title }}</div>
          <el-form-item v-for="key in group.keys" :key="key" :label="catalog[key].label">
            <OptionEditor
              :name="key"
              :meta="catalog[key]"
              :value="selection.options[key]"
              @change="(value) => emitOption(key, value)"
            />
          </el-form-item>
        </template>
        <template v-if="selection.type === 'table'">
          <div class="panel-group-title">表格列</div>
          <TableColumnsEditor
            :columns="selection.options.columns || []"
            :field-options="columnFieldOptions"
            @change="(columns) => emit('columns', columns)"
          />
        </template>
      </el-form>
    </template>

    <template v-else>
      <div class="panel-header"><span>纸张与面板</span></div>
      <el-form label-position="top" size="small" @submit.prevent>
        <div class="panel-group-title">纸张（mm）</div>
        <el-form-item label="常用纸张">
          <el-select
            :model-value="paperPresetKey"
            placeholder="自定义"
            class="!w-full"
            @change="handlePaperPreset"
          >
            <el-option
              v-for="item in PRINT_PAPER_PRESETS"
              :key="item.key"
              :label="item.label"
              :value="item.key"
            />
          </el-select>
        </el-form-item>
        <div class="grid-2">
          <el-form-item label="宽">
            <el-input-number
              :model-value="panelOptions.width"
              :min="10"
              :max="2000"
              :precision="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => value && emit('panel', { width: value })"
            />
          </el-form-item>
          <el-form-item label="高">
            <el-input-number
              :model-value="panelOptions.height"
              :min="10"
              :max="5000"
              :precision="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => value && emit('panel', { height: value })"
            />
          </el-form-item>
          <el-form-item label="页眉线（pt）">
            <el-input-number
              :model-value="panelOptions.paperHeader"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperHeader: value ?? 0 })"
            />
          </el-form-item>
          <el-form-item label="页脚线（pt）">
            <el-input-number
              :model-value="panelOptions.paperFooter"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperFooter: value ?? 0 })"
            />
          </el-form-item>
        </div>
        <div class="panel-group-title">页码</div>
        <el-form-item label="页码格式（只允许 ${paperNo}、${paperCount} 占位符）">
          <DraftInput
            :value="panelOptions.paperNumberFormat"
            placeholder="默认：${paperNo}-${paperCount}"
            clearable
            @change="handlePaperNumberFormat"
          />
        </el-form-item>
        <div class="grid-2">
          <el-form-item label="页码左（pt）">
            <el-input-number
              :model-value="panelOptions.paperNumberLeft"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperNumberLeft: value })"
            />
          </el-form-item>
          <el-form-item label="页码上（pt）">
            <el-input-number
              :model-value="panelOptions.paperNumberTop"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperNumberTop: value })"
            />
          </el-form-item>
        </div>
        <el-form-item v-for="key in PANEL_OPTION_KEYS" :key="key" :label="catalog[key].label">
          <OptionEditor
            :name="key"
            :meta="catalog[key]"
            :value="panelOptions[key]"
            @change="(value) => emit('panel', { [key]: value })"
          />
        </el-form-item>
        <div class="panel-group-title">水印</div>
        <el-form-item label="水印文字">
          <DraftInput
            :value="watermark.content"
            clearable
            @change="(value) => setWatermark({ content: value })"
          />
        </el-form-item>
        <div class="grid-2">
          <el-form-item label="颜色">
            <el-color-picker
              :model-value="watermark.fillstyle || ''"
              show-alpha
              @change="(value) => setWatermark({ fillstyle: value || undefined })"
            />
          </el-form-item>
          <el-form-item label="字号（px）">
            <el-input-number
              :model-value="watermark.fontSize ? parseFloat(watermark.fontSize) : undefined"
              :min="6"
              controls-position="right"
              class="!w-full"
              @change="(value) => setWatermark({ fontSize: value ? `${value}px` : undefined })"
            />
          </el-form-item>
          <el-form-item label="旋转角度">
            <el-input-number
              :model-value="watermark.rotate"
              controls-position="right"
              class="!w-full"
              @change="(value) => setWatermark({ rotate: value })"
            />
          </el-form-item>
          <el-form-item label="附加时间">
            <el-switch
              :model-value="!!watermark.timestamp"
              @change="(value) => setWatermark({ timestamp: !!value })"
            />
          </el-form-item>
        </div>
        <div class="panel-group-title">面板排列</div>
        <div class="grid-2">
          <el-form-item label="排列方式">
            <el-select
              :model-value="layout.layoutType || 'column'"
              class="!w-full"
              @change="(value) => setLayout({ layoutType: value })"
            >
              <el-option label="纵向" value="column" />
              <el-option label="横向" value="row" />
            </el-select>
          </el-form-item>
          <el-form-item label="间隔（mm）">
            <el-input-number
              :model-value="layout.layoutRowGap"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => setLayout({ layoutRowGap: value, layoutColumnGap: value })"
            />
          </el-form-item>
        </div>
      </el-form>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-property-panel {
  padding: 0 12px 16px;

  // 标题吸顶：属性多时滚动仍能看到当前元素与删除按钮
  .panel-header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    padding: 10px 0;
    font-weight: 600;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-lighter);
    align-items: center;
    justify-content: space-between;
  }

  .panel-group-title {
    margin: 12px 0 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 8px;
  }

  // 表单项间距比默认紧凑：属性面板宽度有限
  :deep(.el-form-item) {
    margin-bottom: 8px;
  }
}
</style>
